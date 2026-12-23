/**
 * A Vite plugin that runs the browser half of an app on svelte-lite. The compiler (the
 * `svelte/compiler` that vite-plugin-svelte calls) and the server runtime stay Svelte's own,
 * from the app's node_modules.
 *
 * Every import of `svelte` or `svelte/*` that is resolved for the client environment, in
 * `vite dev` as in `vite build`, goes to the entry point that svelte-lite's package.json names
 * for the `browser` condition (or `default` where there is no `browser`). Imports resolved for
 * the server environment (SSR, prerendering) are left alone.
 *
 * Syntax that svelte-lite does not support is an error, see `syntax.ts`.
 *
 *   plugins: [svelteLite(), sveltekit()]
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { Plugin } from 'vite';
import { UNSUPPORTED, syntax_check } from './syntax.ts';

/** The checkout of svelte-lite that this file is in */
const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');

/**
 * The modules that a compiled component imports to switch on a feature that svelte-lite leaves
 * out. svelte-lite's own versions of these throw when they are evaluated in the browser. Failing
 * where the import is resolved says which component it was, and fails `vite build` too
 */
const LEFT_OUT: Record<string, string> = {
	'svelte/internal/flags/legacy': 'legacy mode: it was compiled without runes',
	'svelte/internal/flags/async': '`experimental.async`',
	'svelte/internal/flags/custom-renderer': 'custom renderers'
};

type Conditions = string | { [condition: string]: string };

export function svelteLite(): Plugin[] {
	return [runtime(), syntax_check()];
}

/** Sends the browser to svelte-lite */
function runtime(): Plugin {
	const { exports }: { exports: Record<string, Conditions> } = JSON.parse(
		fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')
	);

	/** The file that the browser gets for `svelte` or `svelte/<subpath>` */
	function entry(id: string) {
		const conditions = exports[id === 'svelte' ? '.' : `./${id.slice('svelte/'.length)}`];
		const target =
			typeof conditions === 'string' ? conditions : (conditions?.browser ?? conditions?.default);
		return target ? path.join(ROOT, target) : null;
	}

	let app_root = process.cwd();

	return {
		name: 'svelte-lite',
		enforce: 'pre',

		config: {
			// before vite-plugin-svelte's config hook, which reads `optimizeDeps.exclude`
			order: 'pre',
			handler() {
				return {
					// With `svelte` excluded, vite-plugin-svelte does not add Svelte's entry points to
					// `optimizeDeps.include`, and the optimizer leaves imports of `svelte/*` in the
					// dependencies it pre-bundles as they are, for this plugin to resolve. Otherwise
					// the dev server would pre-bundle Svelte's own client runtime
					optimizeDeps: { exclude: ['svelte'] },
					// A cache of pre-bundled dependencies of its own (per checkout), so that a dev
					// server on one runtime does not pick up what the optimizer did for another
					cacheDir: `node_modules/.vite-svelte-lite-${createHash('sha1').update(ROOT).digest('hex').slice(0, 8)}`
				};
			}
		},

		configResolved(config) {
			app_root = config.root;

			// svelte-lite's sources sit outside the app, and the dev server has to be allowed to serve
			// them (`/@fs/...`). In the `config` hook this would take the place of Vite's default,
			// which allows the app itself
			config.server.fs.allow.push(SRC);
		},

		async resolveId(id, importer, options) {
			if (id.startsWith(UNSUPPORTED)) this.error(decodeURIComponent(id.slice(UNSUPPORTED.length)));

			if (this.environment.config.consumer !== 'client') return;

			if (id === 'svelte' || id.startsWith('svelte/')) {
				if (id in LEFT_OUT) {
					this.error(
						`svelte-lite does not support ${LEFT_OUT[id]} (${id} is imported by ${importer})`
					);
				}

				const file = entry(id);
				if (!file) {
					this.error(`svelte-lite has no browser entry point for ${id} (imported by ${importer})`);
				}
				return file;
			}

			// What svelte-lite itself depends on (esm-env) is taken from the app, as if the app had
			// imported it, so that the browser gets one copy, and the dev server serves the one
			// that it has pre-bundled for SvelteKit already
			if (importer?.startsWith(SRC + path.sep) && /^[@a-z]/i.test(id)) {
				return this.resolve(id, path.join(app_root, 'package.json'), {
					...options,
					skipSelf: true
				});
			}
		},

		// a module of Svelte's own runtime in the browser would be a second runtime next to
		// svelte-lite
		load(id) {
			if (this.environment.config.consumer !== 'client') return;

			if (/[\\/]node_modules[\\/]svelte[\\/]/.test(id)) {
				this.error(`Svelte's own runtime reached the browser: ${id}`);
			}
		},

		// A second net under the syntax check, in builds. A helper that is missing from a named
		// import is an error already, but compiled components use `import * as $`, for which the
		// bundler only warns
		onLog(_level, { code, message, id }) {
			if (code !== 'IMPORT_IS_UNDEFINED') return;

			// the module is only named in the text, relative to the working directory
			const text = stripVTControlCharacters(message).split('\n')[0];
			const module = /'(.+)'/.exec(text)?.[1];

			if (module && path.resolve(module) === path.join(SRC, 'internal/client/index.ts')) {
				this.error(`svelte-lite's runtime lacks something that ${id ?? 'the app'} needs: ${text}`);
			}
		}
	};
}
