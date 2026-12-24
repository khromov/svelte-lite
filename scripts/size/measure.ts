/**
 * Builds one small app the way a production build would (rollup with tree-shaking, `DEV` off,
 * terser) and says how large it is. `npm run size` and `npm run size:features` both use this.
 * `SVELTE_IMPL` decides whose runtime it is.
 */
import path from 'node:path';
import zlib from 'node:zlib';
import type { Plugin } from 'rollup';
import { ROOT, UPSTREAM_PKG, get_impl } from '../../harness/paths.ts';
import { bundle, minify, production } from '../prod/bundle.ts';

export interface Scenario {
	name: string;
	files: Record<string, string>;
	entry?: string;
	compilerOptions?: Record<string, unknown>;
}

export interface Size {
	min: number;
	gzip: number;
}

export interface Build extends Size {
	/** What the app's own files look like after compiling, by name */
	compiled: Record<string, string>;
	/** What rollup kept of the runtime's modules, as `module.ts#export`. Terser can still drop some of it */
	kept: string[];
}

const DEFAULT_ENTRY = `import { mount } from 'svelte'; import App from './App.svelte'; mount(App, { target: document.body });`;

const impl = get_impl();
const runtime = production(impl);

const { compile, compileModule } = await import(
	impl === 'lite' ? '../../src/compiler/index.ts' : path.join(UPSTREAM_PKG, 'src/compiler/index.js')
);

/** The app's own files live here, as far as the bundler is concerned */
const APP = '/__app__/';

/** Compiles the files of a scenario */
function compile_files(scenario: Scenario): Map<string, string> {
	const files = new Map<string, string>([[`${APP}entry.js`, scenario.entry ?? DEFAULT_ENTRY]]);

	for (const [name, source] of Object.entries(scenario.files)) {
		const options = { filename: name, generate: 'client', dev: false, ...scenario.compilerOptions };

		if (name.endsWith('.svelte')) {
			const compiled = compile(source, { discloseVersion: false, css: 'external', ...options });
			files.set(APP + name, compiled.js.code);
		} else {
			files.set(APP + name, name.endsWith('.svelte.js') ? compileModule(source, options).js.code : source);
		}
	}

	return files;
}

/** Serves the compiled files of a scenario to the bundler */
function app(files: Map<string, string>): Plugin {
	return {
		name: 'svelte-lite:size',

		resolveId(id, importer) {
			if (id === `${APP}entry.js`) return id;

			if (importer?.startsWith(APP) && id.startsWith('.')) {
				return path.resolve(path.dirname(importer), id);
			}

			return null;
		},

		load(id) {
			return files.get(id) ?? null;
		}
	};
}

export async function build(scenario: Scenario): Promise<Build> {
	const files = compile_files(scenario);
	// without rollup's cache of an earlier build, which makes some of the later ones 26 bytes smaller
	const { chunk } = await bundle(`${APP}entry.js`, [app(files), runtime]);
	const code = await minify(chunk.code);

	return {
		min: Buffer.byteLength(code),
		gzip: zlib.gzipSync(code, { level: 9 }).length,
		compiled: Object.fromEntries([...files].map(([id, code]) => [id.slice(APP.length), code])),
		kept: Object.entries(chunk.modules)
			.filter(([id]) => id.startsWith(ROOT))
			.flatMap(([id, module]) => module.renderedExports.map((name) => `${path.relative(impl === 'lite' ? ROOT : UPSTREAM_PKG, id)}#${name}`))
	};
}

export async function measure(scenario: Scenario): Promise<Size> {
	const { min, gzip } = await build(scenario);
	return { min, gzip };
}
