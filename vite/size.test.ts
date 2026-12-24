/**
 * `npm run size` and `npm run test:prod -- --rolldown` build with rolldown directly, with the options
 * that Vite 8 passes to it (`bundle_as_vite` in scripts/prod/bundle.ts). This holds that against
 * what the Vite of `vite/app` itself builds from the same app, with vite-plugin-svelte and the
 * plugin of svelte-lite, so that the sizes in the README are the sizes of an app.
 */
import { afterAll, expect, test } from 'vitest';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import type * as Vite from 'vite';
import { ROOT } from '../harness/paths.ts';
import { build as build_directly, production } from '../scripts/prod/bundle.ts';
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
