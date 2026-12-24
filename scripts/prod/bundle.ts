/**
 * What a production build does with an app, in two ways. `npm run size` measures the result of
 * both, and `npm run test:prod` runs the result of either.
 *
 * - `rollup`: rollup with tree-shaking, then terser.
 * - `rolldown`: rolldown, which minifies with oxc. That is what Vite 8 builds with, the setup
 *   that svelte-lite is for, and the two do not drop the same code: see "Keeping the bundle
 *   small" in AGENTS.md.
 *
 * In both, `esm-env` is resolved for the browser with `DEV` off.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';
import { rollup, type OutputChunk, type Plugin, type RollupCache } from 'rollup';
import { minify as terser } from 'terser';
import { ROOT, UPSTREAM_PKG, type Impl } from '../../harness/paths.ts';
import { create_resolver } from '../../harness/resolve.ts';

export type Bundler = 'rollup' | 'rolldown';

export const BUNDLERS: Record<Bundler, string> = {
	rollup: 'rollup + terser',
	rolldown: 'rolldown + oxc (Vite 8)'
};

const ESM_ENV = '\0esm-env';

/**
 * Resolves and loads everything that is not the app's own: `svelte` leads to the
 * implementation, the way it does in the suite, and `esm-env` says that this is a production
 * build for the browser. The plugin for the app's own files has to come first.
 *
 * `dev` turns `DEV` on, to tell what a bundle does differently because of that flag from
 * what it does differently because it is a bundle.
 */
export function production(impl: Impl, { dev = false } = {}): Plugin {
	const { resolve, upstream_pkg } = create_resolver(impl);

	return {
		name: 'svelte-lite:production',

		resolveId(id, importer) {
			if (id === 'esm-env') return ESM_ENV;

			const resolved = resolve(id, importer);
			if (resolved) return resolved;

			if (id.startsWith('#')) {
				const entry = upstream_pkg.imports?.[id];
				const target = typeof entry === 'string' ? entry : entry?.default;
				return target ? path.resolve(UPSTREAM_PKG, target) : null;
			}

			if (id.startsWith('.')) return path.resolve(path.dirname(importer!), id);

			return fileURLToPath(import.meta.resolve(id));
		},

		load(id) {
			if (id !== ESM_ENV) return null;
			return `export const DEV = ${dev}; export const BROWSER = true; export const NODE = false;`;
		},

		async transform(code, id) {
			if (!id.endsWith('.ts')) return null;
			return (await transform(code, { loader: 'ts', target: 'esnext' })).code;
		}
	};
}

/**
 * Bundles into one ES module with rollup. With the `cache` of an earlier build, modules that
 * were parsed for that one are not parsed again. What ends up in the bundle is still decided
 * per build.
 */
export async function bundle(
	input: string,
	plugins: Plugin[],
	options: { cache?: RollupCache | false } = {}
): Promise<{ chunk: OutputChunk; cache: RollupCache | undefined }> {
	const build = await rollup({ input, plugins, onwarn() {}, ...options });
	const { output } = await build.generate({ format: 'es' });
	await build.close();

	return { chunk: output[0], cache: build.cache };
}

export async function minify(code: string) {
	const minified = await terser(code, {
		module: true,
		toplevel: true,
		compress: { passes: 2 },
		mangle: true
	});

	return minified.code ?? '';
}

/** As much of rolldown as is used here. It takes rollup's plugins, and its chunks have what rollup's have */
type Rolldown = (options: Record<string, unknown>) => Promise<{
	generate(options: Record<string, unknown>): Promise<{ output: [OutputChunk] }>;
	close(): Promise<void>;
}>;

let rolldown: Rolldown | undefined;

/**
 * The rolldown that Vite builds with: the one that the Vite of `vite/app` depends on. That app
 * has what an app installs, at the versions that svelte-lite supports, and this repo itself is
 * on the older Vite of Svelte's suite, which has no rolldown.
 */
async function load_rolldown(): Promise<Rolldown> {
	try {
		const vite = createRequire(path.join(ROOT, 'vite/app/package.json')).resolve('vite');
		return (await import(createRequire(vite).resolve('rolldown'))).rolldown;
	} catch (error) {
		throw new Error('No rolldown, which comes with the Vite of the test app. Run `npm run setup`, or `npm ci` in vite/app', {
			cause: error
		});
	}
}

/**
 * Bundles into one ES module the way `vite build` does, minified. The options are the ones that
 * Vite 8 gives rolldown for the browser (`resolveRolldownOptions` in its `build.ts`, and the
 * browsers of its default `build.target`). vite/build.test.ts compares the result with what
 * Vite itself builds.
 */
export async function bundle_as_vite(input: string, plugins: Plugin[]): Promise<{ chunk: OutputChunk }> {
	rolldown ??= await load_rolldown();

	const build = await rolldown({
		input,
		plugins,
		platform: 'browser',
		transform: { target: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
		onLog() {}
	});

	const { output } = await build.generate({
		format: 'es',
		minify: true,
		topLevelVar: true,
		generatedCode: { preset: 'es2015' },
		comments: { annotation: false, jsdoc: false, legal: false }
	});

	await build.close();

	return { chunk: output[0] };
}

/** A whole production build: what the browser gets */
export async function build(bundler: Bundler, input: string, plugins: Plugin[]) {
	if (bundler === 'rolldown') return (await bundle_as_vite(input, plugins)).chunk.code;

	return minify((await bundle(input, plugins)).chunk.code);
}
