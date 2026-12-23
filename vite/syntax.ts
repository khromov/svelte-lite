/**
 * The part of the Vite plugin that rejects the syntax svelte-lite does not support, with
 * `check/index.ts`, in every component of an app and of the libraries it uses. Svelte's compiler
 * accepts most of it, and the component then fails in the browser, or silently does less.
 *
 * vite-plugin-svelte compiles in two places, and this checks in front of both:
 *
 * - in `transform`, where components get in `vite build`, and the app's own in dev. It has two
 *   plugins there: one with `enforce: 'pre'` that preprocesses, and one without that compiles.
 *   This one is without as well, and has to be listed first, so that it runs in between
 * - in the optimizer, which pre-bundles libraries in dev, with plugins of its own
 */
import fs from 'node:fs';
import { SourceMap, createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin, ResolvedConfig } from 'vite';
import { check, describe, type CheckOptions, type Finding } from '../check/index.ts';
import { VERSION } from '../src/version.ts';

type CompileOptions = {
	customElement?: boolean | ((options: { filename: string }) => boolean);
	experimental?: { async?: boolean };
};

/** What vite-plugin-svelte shows other plugins of itself, as far as it is used here */
interface SvelteApi {
	options: {
		compilerOptions?: CompileOptions;
		dynamicCompileOptions?: (data: object) => CompileOptions | undefined | Promise<CompileOptions | undefined>;
	};
	/** For `transform.filter`: the extensions of components, `include` and `exclude` */
	filter: object;
	idParser(id: string, ssr: boolean): { filename: string; raw: boolean } | undefined;
}

/** The part of Rolldown's plugins that is used here. This repo is on a Vite without it */
interface OptimizerPlugin {
	name: string;
	options(options: { plugins: Array<{ name?: string } | null | undefined> }): void;
	transform: {
		filter: { id: RegExp };
		handler(code: string, id: string): Promise<string | undefined>;
	};
}

/**
 * In a library that is pre-bundled, a component with a problem is replaced with one that imports
 * this, followed by the problem. The optimizer leaves imports of `svelte/*` alone, so this one
 * gets to `resolveId` in `index.ts` when the browser loads the library, and fails there. An error
 * in the optimizer itself would end the dev server, at its start and for a library that may not
 * even be in use
 */
export const UNSUPPORTED = 'svelte/unsupported-by-svelte-lite/';

/** The directory and package.json of the app's Svelte, which has to be the version that svelte-lite is for */
function find_svelte(app_root: string) {
	const needs = `svelte-lite only runs what the compiler of svelte@${VERSION} produces`;
	let file: string;

	try {
		file = createRequire(path.join(app_root, 'package.json')).resolve('svelte/package.json');
	} catch {
		throw new Error(`${needs}, and ${app_root} has no Svelte. Install svelte@${VERSION}`);
	}

	const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));

	if (pkg.version !== VERSION) {
		throw new Error(`${needs}, and the app has ${pkg.version} (${file}). Install svelte@${VERSION}`);
	}

	return { dir: path.dirname(file), pkg };
}

/** What vite-plugin-svelte makes available, or null if the app does not use it */
function find_api({ plugins }: ResolvedConfig): SvelteApi | null {
	const index = (name: string) => plugins.findIndex((plugin) => plugin.name === name);

	if (index('vite-plugin-svelte') === -1) return null;

	const api: Partial<SvelteApi> | undefined = plugins[index('vite-plugin-svelte:config')]?.api;
	const compile = index('vite-plugin-svelte:compile');

	if (!api?.options || !api.filter || !api.idParser || compile === -1) {
		throw new Error(
			'svelte-lite cannot check components with this version of @sveltejs/vite-plugin-svelte. ' +
				'It is written for version 7, which needs Vite 8'
		);
	}

	if (index('svelte-lite:syntax') > compile) {
		throw new Error('svelteLite() has to come before sveltekit() or svelte() in the `plugins` of Vite');
	}

	return api as SvelteApi;
}

/**
 * Where the finding is in the file on disk, which is not what was checked if there is a
 * preprocessor. Not every preprocessor returns a source map, and without one the position
 * would be wrong, so it only counts if the source has the same text there. Null if it does not
 */
function original_position(finding: Finding, code: string, file: string, map: () => object) {
	let source: string;

	try {
		source = fs.readFileSync(file, 'utf8');
	} catch {
		return finding; // a component that is not a file
	}

	if (source === code) return finding;

	const entry = new SourceMap(map() as any).findEntry(finding.line - 1, finding.column);
	if (!('originalLine' in entry)) return null;

	const { originalLine: line, originalColumn: column } = entry;
	const text = code.slice(finding.start, finding.end).split('\n')[0].slice(0, 10);

	return source.split('\n')[line]?.startsWith(text, column) ? { line: line + 1, column } : null;
}

export function syntax_check(): Plugin {
	let app_root: string;
	let api: SvelteApi | null = null;
	let parse: CheckOptions['parse'];

	/** What is wrong with a component, as the message of an error, or null */
	async function problems(
		code: string,
		filename: string,
		environment: unknown,
		map?: () => object
	): Promise<string | null> {
		const { compilerOptions, dynamicCompileOptions } = api!.options;
		const { customElement, experimental }: CompileOptions = {
			...compilerOptions,
			...(await dynamicCompileOptions?.({
				filename,
				code,
				compileOptions: { ...compilerOptions, filename },
				environment
			}))
		};

		const findings = check(code, {
			parse,
			filename,
			async: !!experimental?.async,
			customElement: typeof customElement === 'function' ? customElement({ filename }) : customElement
		}).filter(({ kind }) => kind !== 'parse error'); // the compiler says more about those

		if (findings.length === 0) return null;

		const name = path.relative(app_root, filename);

		return findings
			.map((finding) => {
				const position = map ? original_position(finding, code, filename, map) : finding;
				const where = position ? name : `${name} after preprocessing`;
				return `svelte-lite does not support ${describe({ ...finding, ...position }, where)}`;
			})
			.join('\n');
	}

	/** A plugin for the optimizer. It gets components as they are published, not preprocessed */
	function library_check(environment: string): OptimizerPlugin {
		let scanning = false;

		return {
			name: 'svelte-lite:syntax',

			// Vite also runs these plugins when it looks for what to pre-bundle, on a component's
			// script alone
			options({ plugins }) {
				scanning = plugins.some((plugin) => plugin?.name === 'vite:dep-scan:resolve');
			},

			transform: {
				filter: { id: /^[^?#]+\.svelte(?:[?#]|$)/ },
				async handler(code, id) {
					if (scanning || !api) return;

					const message = await problems(code, id, { name: environment });
					if (!message) return;

					// still a component, as vite-plugin-svelte compiles it next
					const specifier = JSON.stringify(UNSUPPORTED + encodeURIComponent(message));
					return `<svelte:options runes /><script>import ${specifier};</script>`;
				}
			}
		};
	}

	const plugin = {
		name: 'svelte-lite:syntax',

		configEnvironment(name) {
			return { optimizeDeps: { rolldownOptions: { plugins: [library_check(name)] } } } as object;
		},

		async configResolved(config) {
			const { dir, pkg } = find_svelte(config.root);

			app_root = config.root;
			api = find_api(config);
			if (!api) return;

			// the file that vite-plugin-svelte imports as well
			const compiler = path.join(dir, pkg.exports['./compiler'].default);
			({ parse } = await import(pathToFileURL(compiler).href));

			plugin.transform.filter = api.filter;
		},

		transform: {
			filter: {},
			async handler(code, id) {
				const request = api?.idParser(id, this.environment.config.consumer === 'server');
				if (!request || request.raw) return;

				const message = await problems(code, request.filename, this.environment, () =>
					this.getCombinedSourcemap()
				);
				if (message) this.error({ message, id: request.filename });
			}
		}
	} satisfies Plugin as Plugin & { transform: { filter: object } };

	return plugin;
}
