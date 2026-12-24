/**
 * Hydration in a production build. `npm run test:prod` only mounts, and the suite hydrates with
 * `DEV` on and every module loaded, so neither runs the code that is left of hydration once a
 * bundler has folded `hydrating` and dropped what it took for unused. Here an app is rendered by
 * the server runtime, built for production by each of the two bundlers (see
 * scripts/prod/bundle.ts) and hydrated in jsdom. It has to keep the nodes of the server, and
 * end up with the DOM that the same app has when it is mounted, before and after a click.
 *
 * `SVELTE_IMPL=upstream npm run test:unit tests` runs the same against Svelte itself, as a control.
 */
import { describe, expect, test } from 'vitest';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import type { Plugin } from 'rollup';
import { ROOT, UPSTREAM_PKG, get_impl } from '../harness/paths.ts';
import { BUNDLERS, build, bundle, production, type Bundler } from '../scripts/prod/bundle.ts';
import { scenarios } from '../scripts/size/app.ts';

const impl = get_impl();

const { compile } = await import(
	impl === 'lite' ? '../src/compiler/index.ts' : path.join(UPSTREAM_PKG, 'src/compiler/index.js')
);

const SERVER = impl === 'lite' ? path.join(ROOT, 'src/index-server.ts') : path.join(UPSTREAM_PKG, 'src/index-server.js');

interface Case {
	files: Record<string, string>;
	/** What to click once it is there */
	click: string;
	/** Changes the HTML of the server into one that does not fit the app */
	spoil?: (html: string) => string;
}

const blocks = `
	<script>
		let on = $state(true);
		let list = $state([1, 2, 3]);
		let tag = $state('b');
		const promise = Promise.resolve(5);
		const html = '<i>x</i>';
	</script>
	<svelte:head><title>t</title></svelte:head>
	{#if on}<p>yes</p>{:else}<p>no</p>{/if}
	{#each list as x (x)}<span>{x}</span>{:else}none{/each}
	{#key on}<em>{on}</em>{/key}
	{#await promise}wait{:then value}<u>{value}</u>{/await}
	<svelte:element this={tag}>dynamic</svelte:element>
	{@html html}
	<svelte:boundary><q>{on}</q>{#snippet failed()}failed{/snippet}</svelte:boundary>
	<input value={tag} /><select><option selected={on}>a</option><option>b</option></select>
	<button onclick={() => { on = !on; list = [3, 1, 4]; tag = 'i'; }}>go</button>`;

const cases: Record<string, Case> = {
	'an app of three components': {
		files: scenarios.find((scenario) => scenario.name === 'realistic-app')!.files,
		click: 'button'
	},
	'every kind of block': {
		files: { 'App.svelte': blocks },
		click: 'button'
	},
	'an `{#if}` that the server rendered the other way': {
		files: { 'App.svelte': blocks },
		click: 'button',
		spoil: (html) => html.replace('<!--[0--><p>yes</p>', '<!--[-1--><p>no</p>')
	},
	'a list with an item missing': {
		files: { 'App.svelte': blocks },
		click: 'button',
		spoil: (html) => html.replace('<span>3</span>', '')
	}
};

const APP = '/__app__/';

function app(files: Record<string, string>, generate: 'client' | 'server', entry: string): Plugin {
	return {
		name: 'hydration',
		resolveId(id, importer) {
			if (id === 'svelte' && generate === 'server') return SERVER;
			if (id.startsWith(APP)) return id;
			if (id.startsWith('node:')) return { id, external: true };
			if (importer?.startsWith(APP) && id.startsWith('.')) {
				return path.posix.join(path.posix.dirname(importer), id);
			}
		},
		load(id) {
			if (id === `${APP}entry.js`) return entry;
			if (!id.startsWith(APP)) return;

			const file = id.slice(APP.length);
			return compile(files[file], { filename: file, generate, dev: false, runes: true }).js.code;
		}
	};
}

/** What the server sends for the app */
async function render(files: Record<string, string>): Promise<{ head: string; body: string }> {
	// (the two strings and not what `render` returns, which is a promise as well)
	const entry = `
		import { render } from 'svelte/server';
		import App from './App.svelte';

		const result = render(App);
		export const head = result.head, body = result.body;`;

	const { chunk } = await bundle(`${APP}entry.js`, [app(files, 'server', entry), production(impl)]);

	return import(`data:text/javascript;base64,${Buffer.from(chunk.code).toString('base64')}`);
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

/** The app in a page, by `mount` or by `hydrate` of what the server rendered, and after a click */
async function run(bundler: Bundler, { files, click }: Case, server?: { head: string; body: string }) {
	const start = server ? 'hydrate' : 'mount';
	const entry = `import { ${start} } from 'svelte'; import App from './App.svelte'; ${start}(App, { target: document.querySelector('main') });`;
	const code = await build(bundler, `${APP}entry.js`, [app(files, 'client', entry), production(impl)]);

	const { window } = new JSDOM(
		`<!DOCTYPE html><head>${server?.head ?? ''}</head><body><main>${server?.body ?? ''}</main></body>`,
		{ url: 'http://localhost', runScripts: 'outside-only', pretendToBeVisual: true }
	);

	/** Warnings, and errors that nothing caught */
	const said: string[] = [];

	window.console.warn = window.console.error = (...args: unknown[]) => void said.push(args.join(' '));
	window.addEventListener('error', (event) => void said.push(String(event.error ?? event.message)));

	const main = window.document.querySelector('main')!;
	const from_server = [...main.querySelectorAll('*')];
	// without the comments, which a mount does not have in the same places
	const look = () => `${window.document.title} | ${main.innerHTML.replace(/<!--.*?-->/g, '')}`;

	window.eval(`(() => {${code}})()`);
	await settle();
	const before = look();
	const kept = from_server.filter((node) => main.contains(node)).length;

	main.querySelector<HTMLElement>(click)!.click();
	await settle();
	const after = look();

	window.close();

	return { before, after, kept, of: from_server.length, said };
}

describe.each(Object.keys(BUNDLERS) as Bundler[])('a production build by %s', (bundler) => {
	test.each(Object.keys(cases))('hydrates %s', async (name) => {
		const { spoil, ...options } = cases[name];
		const server = await render(options.files);
		const html = spoil ? spoil(server.body) : server.body;

		// (or the case tests nothing)
		if (spoil) expect(html).not.toBe(server.body);

		const mounted = await run(bundler, options);
		const hydrated = await run(bundler, options, { head: server.head, body: html });

		expect(hydrated.before).toBe(mounted.before);
		expect(hydrated.after).toBe(mounted.after);
		expect(mounted.after).not.toBe(mounted.before);

		expect(hydrated.said).toEqual([]);

		// (a block that does not fit is rendered again, without a warning)
		if (!spoil) expect(hydrated.kept).toBe(hydrated.of);
	});
});
