import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, createServer, type Rollup, type ViteDevServer } from 'vite';
import { ROOT } from '../harness/paths.ts';
import { VERSION } from '../src/version.ts';
import { svelteLite } from './index.ts';

const own = (file: string) => path.join(ROOT, file);

/** An app with a `svelte` and an `esm-env` of its own to tell apart from svelte-lite's */
let app: string;

const in_app = (file: string) => path.join(app, file);

beforeAll(() => {
	app = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'svelte-lite-vite-')));

	const files: Record<string, string> = {
		'package.json': '{ "type": "module" }',
		'main.js': `
			import { mount } from 'svelte';
			import * as $ from 'svelte/internal/client';
			console.log(mount, $.from_html);`,
		'legacy.js': `import 'svelte/internal/flags/legacy';`,
		'second-runtime.js': `import './node_modules/svelte/index.js';`,
		'node_modules/svelte/package.json': `{ "version": "${VERSION}", "type": "module", "exports": { ".": "./index.js", "./package.json": "./package.json" } }`,
		'node_modules/svelte/index.js': `export const mount = 'the mount of Svelte';`,
		'node_modules/esm-env/package.json':
			'{ "type": "module", "exports": { ".": "./index.js", "./*": "./index.js" } }',
		'node_modules/esm-env/index.js': `export const DEV = false; export const BROWSER = true; export default false;`
	};

	for (const [file, content] of Object.entries(files)) {
		fs.mkdirSync(path.dirname(in_app(file)), { recursive: true });
		fs.writeFileSync(in_app(file), content);
	}
});

afterAll(() => fs.rmSync(app, { recursive: true, force: true }));

describe('resolving', () => {
	let server: ViteDevServer;

	beforeAll(async () => {
		server = await createServer({
			root: app,
			configFile: false,
			logLevel: 'silent',
			server: { middlewareMode: true, ws: false },
			optimizeDeps: { noDiscovery: true },
			plugins: [svelteLite()]
		});
	});

	afterAll(() => server.close());

	const resolve = async (environment: 'client' | 'ssr', id: string, importer = in_app('main.js')) =>
		(await server.environments[environment].pluginContainer.resolveId(id, importer))?.id;

	test('the browser gets the client build of svelte-lite', async () => {
		expect(await resolve('client', 'svelte')).toBe(own('src/index-client.ts'));
		expect(await resolve('client', 'svelte/store')).toBe(own('src/store/index-client.ts'));
		// has no `browser` condition
		expect(await resolve('client', 'svelte/internal/client')).toBe(own('src/internal/client/index.ts'));
	});

	test("the server keeps the app's Svelte", async () => {
		expect(await resolve('ssr', 'svelte')).toBe(in_app('node_modules/svelte/index.js'));
	});

	test('an entry point that svelte-lite does not have is an error, not a fallback to Svelte', async () => {
		const importer = in_app('main.js');

		await expect(resolve('client', 'svelte/legacy')).rejects.toThrow(
			`no browser entry point for svelte/legacy (imported by ${importer})`
		);
		// only has types
		await expect(resolve('client', 'svelte/action')).rejects.toThrow('no browser entry point');
	});

	test.each([
		['legacy', 'legacy mode'],
		['async', '`experimental.async`'],
		['custom-renderer', 'custom renderers']
	])('the flag for %s fails, and names the component', async (flag, feature) => {
		const importer = in_app('App.svelte');
		const id = `svelte/internal/flags/${flag}`;

		await expect(resolve('client', id, importer)).rejects.toThrow(`does not support ${feature}`);
		await expect(resolve('client', id, importer)).rejects.toThrow(`imported by ${importer}`);
	});

	test("what svelte-lite depends on comes from the app, and the app's own imports are left alone", async () => {
		const esm_env = in_app('node_modules/esm-env/index.js');

		expect(await resolve('client', 'esm-env', own('src/internal/client/runtime.ts'))).toBe(esm_env);
		expect(await resolve('client', './legacy.js')).toBe(in_app('legacy.js'));
	});

	test("Svelte's own runtime does not load in the browser", async () => {
		const file = in_app('node_modules/svelte/index.js');
		const load = (environment: 'client' | 'ssr') =>
			server.environments[environment].pluginContainer.load(file);

		await expect(load('client')).rejects.toThrow(`Svelte's own runtime reached the browser: ${file}`);
		expect(await load('ssr')).toBeNull();
	});

	test('the dev server may serve the runtime, and does not pre-bundle Svelte', () => {
		const { config } = server;

		expect(config.server.fs.allow).toContain(own('src'));
		expect(config.optimizeDeps.exclude).toContain('svelte');
		expect(path.basename(config.cacheDir)).toStartWith('.vite-svelte-lite-');
	});
});

describe('building', () => {
	const bundle = async (entry: string) => {
		const result = await build({
			root: app,
			configFile: false,
			logLevel: 'silent',
			plugins: [svelteLite()],
			build: { write: false, rollupOptions: { input: in_app(entry) } }
		});
		return (result as Rollup.RollupOutput).output[0];
	};

	test('an app is bundled with svelte-lite alone', async () => {
		const { moduleIds, code } = await bundle('main.js');

		expect(moduleIds).toContain(own('src/internal/client/render.ts'));
		expect(moduleIds.filter((id) => id.includes('node_modules/svelte/'))).toEqual([]);
		expect(code).not.toContain('the mount of Svelte');
	});

	test('a component in legacy mode and a second runtime fail the build', async () => {
		await expect(bundle('legacy.js')).rejects.toThrow('does not support legacy mode');
		await expect(bundle('second-runtime.js')).rejects.toThrow("Svelte's own runtime reached the browser");
	});
});
