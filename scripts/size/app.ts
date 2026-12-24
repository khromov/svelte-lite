/**
 * The small apps that `npm run size` measures, and what serves one to a bundler. Each is the
 * files of an app and, where it does more than mount `App.svelte`, its entry module.
 */
import path from 'node:path';
import type { Plugin } from 'rollup';
// plain data modules, taken over from the size study of Svelte
import features from './features.mjs';
import realistic from './realistic.mjs';

export interface Scenario {
	name: string;
	files: Record<string, string>;
	entry?: string;
	compilerOptions?: Record<string, unknown>;
}

export const DEFAULT_ENTRY = `import { mount } from 'svelte'; import App from './App.svelte'; mount(App, { target: document.body });`;

/** The app's own files live here, as far as the bundler is concerned */
const APP = '/__app__/';

/** What to bundle */
export const ENTRY = `${APP}entry.js`;

export const scenarios = ([...features, ...realistic] as Scenario[]).filter(
	(scenario) => scenario.name !== 'empty-entry'
);

type Compile = (source: string, options: Record<string, unknown>) => { js: { code: string } };

/** Compiles the files of a scenario and serves them to the bundler */
export function app(scenario: Scenario, { compile, compileModule }: { compile: Compile; compileModule: Compile }): Plugin {
	const files = new Map<string, string>([[ENTRY, scenario.entry ?? DEFAULT_ENTRY]]);

	for (const [name, source] of Object.entries(scenario.files)) {
		const options = { filename: name, generate: 'client', dev: false, ...scenario.compilerOptions };

		if (name.endsWith('.svelte')) {
			const compiled = compile(source, { discloseVersion: false, css: 'external', ...options });
			files.set(APP + name, compiled.js.code);
		} else {
			files.set(APP + name, name.endsWith('.svelte.js') ? compileModule(source, options).js.code : source);
		}
	}

	return {
		name: 'svelte-lite:size',

		resolveId(id, importer) {
			if (id === ENTRY) return id;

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
