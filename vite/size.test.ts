/**
 * What the sizes in the README rest on.
 *
 * `npm run size` and `npm run test:prod -- --rolldown` build with rolldown directly, with the options
 * that Vite 8 passes to it (`bundle_as_vite` in scripts/prod/bundle.ts). The first half holds
 * that against what the Vite of `vite/app` itself builds from the same app, with
 * vite-plugin-svelte and the plugin of svelte-lite, so that the sizes are the sizes of an app.
 *
 * The second half is about the flags in src/internal/client/flags.ts, which keep the code of a
 * feature out of an app that does not use it. That only works where the bundler takes a flag
 * that nothing sets for a constant, and oxc is easily kept from it.
 */
import { afterAll, describe, expect, test } from 'vitest';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import type * as Vite from 'vite';
import { ROOT } from '../harness/paths.ts';
import { BUNDLERS, build as build_directly, production, type Bundler } from '../scripts/prod/bundle.ts';
import { DEFAULT_ENTRY, ENTRY, app, scenarios } from '../scripts/size/app.ts';
import * as compiler from '../src/compiler/index.ts';
import { svelteLite } from './index.ts';

const APP = path.join(ROOT, 'vite/app');
const MODULES = path.join(APP, 'node_modules');

if (!fs.existsSync(MODULES)) {
	throw new Error('The test app has no dependencies. Run `npm run setup`, or `npm ci` in vite/app');
}

const app_require = createRequire(path.join(APP, 'package.json'));
const from_app = (name: string) => import(app_require.resolve(name));

const { build }: typeof Vite = await from_app('vite');
const { svelte } = await from_app('@sveltejs/vite-plugin-svelte');

const dirs: string[] = [];
afterAll(() => dirs.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));

const gzip = (code: string) => zlib.gzipSync(code, { level: 9 }).length;

/** The scenario as an app on disk, built by Vite */
async function build_with_vite(name: string) {
	const scenario = scenarios.find((scenario) => scenario.name === name)!;
	const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'svelte-lite-size-')));
	dirs.push(dir);

	fs.mkdirSync(path.join(dir, 'node_modules'));
	for (const dependency of ['svelte', 'esm-env']) {
		fs.symlinkSync(path.join(MODULES, dependency), path.join(dir, 'node_modules', dependency));
	}

	const files = { 'package.json': '{ "type": "module" }', 'main.js': scenario.entry ?? DEFAULT_ENTRY, ...scenario.files };
	for (const [file, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, file), content);

	// vitest sets it to `test`, and Vite builds for development unless it says `production`
	const node_env = process.env.NODE_ENV;
	process.env.NODE_ENV = 'production';

	const result = await build({
		root: dir,
		configFile: false,
		logLevel: 'silent',
		plugins: [
			svelteLite(),
			svelte({ configFile: false, compilerOptions: { ...scenario.compilerOptions, discloseVersion: false } })
		],
		build: { write: false, modulePreload: false, rolldownOptions: { input: path.join(dir, 'main.js') } }
	} as Vite.InlineConfig).finally(() => {
		process.env.NODE_ENV = node_env;
	});

	const chunks = (result as Vite.Rollup.RollupOutput).output.filter((file) => file.type === 'chunk');
	expect(chunks.length).toBe(1);

	return chunks[0].code;
}

// An app that only mounts, one that hydrates, and one with transitions: between them they
// depend on every flag that a build has to fold
test.each(['counter', 'realistic-app', 'realistic-app+hydrate', 'realistic-app+transitions'])(
	'%s is the size that Vite 8 builds it to',
	async (name) => {
		const scenario = scenarios.find((scenario) => scenario.name === name)!;

		const direct = await build_directly('rolldown', ENTRY, [app(scenario, compiler), production('lite')]);
		const vite = await build_with_vite(name);

		// (they are the same to the byte as this is written. The slack is for another version of
		// vite-plugin-svelte, which decides what the compiled components look like)
		expect(Math.abs(gzip(direct) - gzip(vite))).toBeLessThanOrEqual(10);
	}
);

const FLAGS = path.join(ROOT, 'src/internal/client/flags.ts');
const flags_source = fs.readFileSync(FLAGS, 'utf8');
const flags = [...flags_source.matchAll(/^export let (\w+) = false;$/gm)].map((match) => match[1]);

/**
 * The flags that each of these apps sets. A counter is not among the apps: it has no derived, but
 * `template_effect` creates one if it is given expressions, and rolldown does not see that no
 * call in the app gives it any. So `has_deriveds` stays there, for 0.7 kB, which rollup drops
 */
const SETS: Record<string, string[]> = {
	static: [],
	'realistic-app': ['has_effects', 'has_deriveds'],
	'realistic-app+hydrate': ['has_effects', 'has_deriveds', 'hydrating'],
	'realistic-app+transitions': ['has_effects', 'has_deriveds', 'has_transitions', 'has_animations']
};

/** flags.ts with these flags as constants that nothing writes: what a bundler should make of them */
function constants(names: string[]) {
	let code = flags_source;

	for (const name of names) {
		const declared = code.replace(`export let ${name} = false;`, `export const ${name} = false;`);
		const unwritten = declared.replace(new RegExp(`^\\t+${name} = \\w+;\\n`, 'm'), '');

		// (or this compares a build with itself)
		expect(declared).not.toBe(code);
		expect(unwritten).not.toBe(declared);

		code = unwritten;
	}

	return code;
}

async function build_app(bundler: Bundler, name: string, constant: string[] = []) {
	const scenario = scenarios.find((scenario) => scenario.name === name)!;
	const flags_module = constants(constant);

	return build_directly(bundler, ENTRY, [
		app(scenario, compiler),
		{ name: 'constant-flags', load: (id) => (id === FLAGS ? flags_module : null) },
		production('lite')
	]);
}

describe.each(Object.keys(BUNDLERS) as Bundler[])('built by %s', (bundler) => {
	test('there are flags', () => {
		expect(flags).toContain('hydrating');
		expect(flags.length).toBeGreaterThan(9);
	});

	test.each(Object.keys(SETS))('%s has nothing of the features that it does not use', async (name) => {
		const unused = flags.filter((flag) => !SETS[name].includes(flag));

		expect(await build_app(bundler, name)).toBe(await build_app(bundler, name, unused));
	});

	// the other way around, so that the test above is known to notice
	test.each(Object.keys(SETS).filter((name) => SETS[name].length > 0))(
		'%s has the features that it does use',
		async (name) => {
			const built = await build_app(bundler, name);

			for (const flag of SETS[name]) {
				expect(await build_app(bundler, name, [flag])).not.toBe(built);
			}
		}
	);
});
