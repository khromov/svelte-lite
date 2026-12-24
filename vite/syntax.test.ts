/**
 * The syntax check in apps on the versions of Vite, vite-plugin-svelte and Svelte that are
 * installed in `vite/app`, in dev and as a build.
 */
import { afterAll, describe, expect, test } from 'vitest';
import MagicString from 'magic-string';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import type * as Vite from 'vite';
import { ROOT } from '../harness/paths.ts';
import { VERSION } from '../src/version.ts';
import { svelteLite } from './index.ts';

const APP = path.join(ROOT, 'vite/app');
const MODULES = path.join(APP, 'node_modules');

if (!fs.existsSync(MODULES)) {
	throw new Error('The test app has no dependencies. Run `npm run setup`, or `npm ci` in vite/app');
}

const app_require = createRequire(path.join(APP, 'package.json'));
const from_app = (name: string) => import(app_require.resolve(name));

const { build, createLogger, createServer }: typeof Vite = await from_app('vite');
const { svelte } = await from_app('@sveltejs/vite-plugin-svelte');

type Files = Record<string, string>;

const dirs: string[] = [];
afterAll(() => dirs.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));

function create_app(files: Files) {
	const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'svelte-lite-app-')));
	dirs.push(dir);

	fs.mkdirSync(path.join(dir, 'node_modules'));
	for (const name of ['svelte', 'esm-env', 'vite']) {
		if (`node_modules/${name}/package.json` in files) continue;
		fs.symlinkSync(path.join(MODULES, name), path.join(dir, 'node_modules', name));
	}

	const all: Files = {
		'package.json': '{ "type": "module" }',
		'index.html': '<script type="module" src="/main.js"></script>',
		'main.js': `
			import { mount } from 'svelte';
			import App from './App.svelte';
			mount(App, { target: document.body });`,
		...files
	};

	for (const [file, content] of Object.entries(all)) {
		fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
		fs.writeFileSync(path.join(dir, file), content);
	}

	return dir;
}

const library = (component: string): Files => ({
	'App.svelte': `<script>import { Lib } from 'lib';</script><Lib />`,
	'node_modules/lib/package.json': JSON.stringify({
		name: 'lib',
		version: '1.0.0',
		type: 'module',
		exports: { '.': { svelte: './index.js', default: './index.js' } },
		peerDependencies: { svelte: '^5.0.0' }
	}),
	'node_modules/lib/index.js': `export { default as Lib } from './Lib.svelte';`,
	'node_modules/lib/Lib.svelte': component
});

/** As in the template of SvelteKit: libraries choose for themselves whether to use runes */
const runes = ({ filename }: { filename: string }) => (filename.includes('node_modules') ? undefined : true);

const config = (root: string, { compilerOptions, ...options }: any = {}, plugins?: any[]): Vite.InlineConfig => ({
	root,
	configFile: false,
	logLevel: 'silent',
	plugins: plugins ?? [
		svelteLite(),
		svelte({ configFile: false, compilerOptions: { runes, ...compilerOptions }, ...options })
	]
});

async function run_build(root: string, options?: object) {
	const result = await build({ ...config(root, options), build: { write: false } });
	return (result as Vite.Rollup.RollupOutput).output[0].code;
}

/** Loads `url` from the dev server like a browser, and for a library what it is pre-bundled as */
async function run_dev(root: string, url = '/App.svelte', options?: object) {
	const errors: string[] = [];
	const logger = createLogger('error');
	logger.error = (message) => void errors.push(message);

	const server = await createServer({
		...config(root, options),
		customLogger: logger,
		server: { host: '127.0.0.1', port: 0 }
	});

	try {
		await server.listen();
		const { port } = server.httpServer!.address() as { port: number };
		const load = async (url: string) => {
			const response = await fetch(`http://127.0.0.1:${port}${url}`);
			return { status: response.status, body: await response.text() };
		};

		let { status, body } = await load(url);
		const pre_bundled = /"([^"]*\/deps\/lib\.js[^"]*)"/.exec(body)?.[1];
		if (pre_bundled) ({ status, body } = await load(pre_bundled));

		return { status, body, pre_bundled: !!pre_bundled, errors: errors.join('\n') };
	} finally {
		await server.close();
	}
}

/** That an app fails with the message, in dev and as a build */
async function expect_error(files: Files, message: string, options?: object) {
	await expect(run_build(create_app(files), options)).rejects.toThrow(message);

	const dev = await run_dev(create_app(files), undefined, options);
	expect(dev.errors).toContain(message);
	expect(dev.status).toBe(500);

	return dev;
}

test('the test app has the Svelte that svelte-lite is for', () => {
	const pkg = JSON.parse(fs.readFileSync(path.join(APP, 'package.json'), 'utf8'));
	expect(pkg.devDependencies.svelte).toBe(VERSION);
});

describe('components of the app', () => {
	test('one that svelte-lite supports works', async () => {
		const files = {
			'App.svelte': `<script>let n = $state(0);</script><button onclick={() => n++} class:odd={n % 2}>{n}</button>`
		};

		expect(await run_build(create_app(files))).toContain('<button>');

		const { status, errors } = await run_dev(create_app(files));
		expect({ status, errors }).toEqual({ status: 200, errors: '' });
	});

	// these compile, and then throw in the browser, do nothing, or happen to work
	test.each([
		['<a href="/" on:click|preventDefault={() => {}}>x</a>', '`on:click|preventDefault`', 13],
		['<Child on:done={() => {}} />', '`on:done`', 8],
		['<Child let:item>{item}</Child>', '`let:item`', 8],
		['<button on:click={() => {}}>x</button>', '`on:click`', 9],
		['<slot />', '`<slot>`', 1],
		['<svelte:component this={Child} />', '`<svelte:component>`', 1]
	])('%s fails', async (markup, found, column) => {
		const files = {
			'App.svelte': `<script>\n\timport Child from './Child.svelte';\n</script>\n${markup}`,
			'Child.svelte': `<p>child</p>`
		};

		const { errors } = await expect_error(files, `svelte-lite does not support ${found}`);
		expect(errors).toContain(`(App.svelte:4:${column})`);
	});

	test('everything that is wrong with a component is in one error', async () => {
		const files = { 'App.svelte': `<button on:click={() => {}}>x</button>\n<slot />` };

		await expect_error(files, '(App.svelte:1:9)');
		await expect_error(files, '(App.svelte:2:1)');
	});

	test('a component that does not parse is left to the compiler', async () => {
		const { errors } = await expect_error({ 'App.svelte': `<button on:click>{#if}` }, 'Expected whitespace');
		expect(errors).not.toContain('svelte-lite does not support');
	});
});

describe('preprocessed components', () => {
	// long enough for the wrong position to be in the file as well
	const files = {
		'App.svelte': `<p>TITLE</p>\n<button on:click={() => {}}>x</button>\n<p>one more</p>\n<p>and another</p>`
	};

	test('are checked as the compiler gets them, and the error is about the file', async () => {
		const markup = ({ content, filename }: { content: string; filename: string }) => {
			const s = new MagicString(content);
			s.prepend('<!-- one -->\n<!-- two -->\n');
			s.replace('TITLE', 'a longer title');
			return { code: s.toString(), map: s.generateMap({ source: filename, hires: true }) };
		};

		await expect_error(files, '`on:click`, an `on:` directive (App.svelte:2:9)', { preprocess: { markup } });
	});

	test('without a source map, the error says that it is not about the file', async () => {
		const markup = ({ content }: { content: string }) => ({ code: `<!-- one -->\n<!-- two -->\n${content}` });

		await expect_error(files, '(App.svelte after preprocessing:4:9)', { preprocess: { markup } });
	});

	test('syntax that a preprocessor takes out is fine, and other extensions are checked too', async () => {
		const options = {
			extensions: ['.svelte', '.svx'],
			preprocess: {
				markup: ({ content, filename }: { content: string; filename: string }) =>
					filename.endsWith('.svx') ? { code: content.replace('@click', 'on:click') } : undefined
			}
		};
		const app = (markup: string) => ({
			'App.svelte': `<script>import Page from './Page.svx';</script><Page />`,
			'Page.svx': markup
		});

		expect(await run_build(create_app(app('<b>x</b>')), options)).toContain('<b>x</b>');
		await expect(run_build(create_app(app('<b @click={() => {}}>x</b>')), options)).rejects.toThrow(
			'(Page.svx after preprocessing:1:4)'
		);
	});
});

describe('compiler options', () => {
	const files = { 'App.svelte': `<slot />` };

	test('a custom element may have a `<slot>`', async () => {
		expect(await run_build(create_app(files), { compilerOptions: { customElement: true } })).toContain('slot');
		expect(
			await run_build(create_app(files), { dynamicCompileOptions: () => ({ customElement: true }) })
		).toContain('slot');
	});

	test('`experimental.async` fails as a whole, and not for each `await`', async () => {
		const options = { compilerOptions: { experimental: { async: true } } };

		await expect_error({ 'App.svelte': `{await 1}` }, 'svelte-lite does not support `experimental.async`', options);
	});
});

describe('libraries', () => {
	test('one that svelte-lite supports works, pre-bundled', async () => {
		const files = library(`<script>let n = $state(0);</script><button onclick={() => n++}>{n}</button>`);

		expect(await run_build(create_app(files))).toContain('<button>');

		const { status, errors, pre_bundled } = await run_dev(create_app(files));
		expect({ status, errors, pre_bundled }).toEqual({ status: 200, errors: '', pre_bundled: true });
	});

	test.each([
		['<button on:click={() => {}}>x</button>', '`on:click`, an `on:` directive (node_modules/lib/Lib.svelte:1:9)'],
		['<script>export let label;</script>{label}', '`export let`'],
		// nothing to find in the source, but not compiled with runes
		['<p>x</p>', 'legacy mode']
	])('%s fails', async (component, message) => {
		const { pre_bundled } = await expect_error(library(component), message);
		expect(pre_bundled).toBe(true);
	});

	test('are found by Vite before it starts, which looks at the script of a component alone', async () => {
		const files = {
			...library(`<p>x</p>`),
			// as markup, this would be an `{await ...}`
			'App.svelte': `<script>
				import { Lib } from 'lib';
				const wait = async () => {await Promise.resolve()};
			</script><Lib {wait} />`,
			'node_modules/lib/Lib.svelte': `<script>let { wait } = $props();</script><button onclick={wait}>x</button>`
		};

		const { status, errors, pre_bundled } = await run_dev(create_app(files));
		expect({ status, errors, pre_bundled }).toEqual({ status: 200, errors: '', pre_bundled: true });
	});

	test('one that fails does not take the rest of the app with it', async () => {
		const files = library(`<button on:click={() => {}}>x</button>`);
		const { status, body } = await run_dev(create_app(files), '/main.js');

		expect(status).toBe(200);
		expect(body).toContain('mount(App');
	});
});

test('a helper that the runtime lacks fails a build, also without anything for the check to find', async () => {
	const files = {
		'main.js': `import * as $ from 'svelte/internal/client'; $.preventDefault(() => {});`
	};

	await expect(run_build(create_app(files))).rejects.toThrow(
		/svelte-lite's runtime lacks something that .*main\.js needs: .*`preventDefault`/
	);
});

describe('setups that cannot work', () => {
	const files = { 'App.svelte': '<p>x</p>' };
	const other_svelte = (version: string) => ({
		...files,
		'node_modules/svelte/package.json': JSON.stringify({ name: 'svelte', version })
	});
	const start = (root: string, plugins?: any[]) => build({ ...config(root, {}, plugins), build: { write: false } });

	test('another version of Svelte', async () => {
		await expect(start(create_app(other_svelte('5.59.1')))).rejects.toThrow(
			`only runs what the compiler of svelte@${VERSION} produces, and the app has 5.59.1`
		);
	});

	test('the plugin after the one of Svelte', async () => {
		await expect(start(create_app(files), [svelte({ configFile: false }), svelteLite()])).rejects.toThrow(
			'svelteLite() has to come before'
		);
	});

	test('a vite-plugin-svelte that does not show what the check needs', async () => {
		await expect(start(create_app(files), [svelteLite(), { name: 'vite-plugin-svelte' }])).rejects.toThrow(
			'this version of @sveltejs/vite-plugin-svelte'
		);
	});
});
