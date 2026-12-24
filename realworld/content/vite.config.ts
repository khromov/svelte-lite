import { callouts } from '@mdsvex/plugin-callouts';
import { anchors } from '@mdsvex/plugin-anchors';
import { page_data } from '@mdsvex/plugin-page-data';
import { tabs } from '@mdsvex/plugin-tabs';
import { toc } from '@mdsvex/plugin-toc';
import adapter from '@sveltejs/adapter-node';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import { mdsvex } from 'mdsvex';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineConfig } from 'vite';

// RUNTIME=lite puts svelte-lite (the checkout this app sits in) under the browser half of the
// app. Without it the app is a plain SvelteKit app. Nothing else differs between the two builds.
const lite = process.env.RUNTIME === 'lite';
const plugin = lite
	? await import(pathToFileURL(path.resolve(import.meta.dirname, '../../vite/index.ts')).href)
	: null;

export default defineConfig({
	// source maps for measure.ts, which says where the bytes come from. `hidden`: the JavaScript
	// itself is what it would be without them
	build: { sourcemap: 'hidden' },
	plugins: [
		plugin?.svelteLite(),
		enhancedImages(),
		mdsvex({
			extensions: ['.md'],
			heading_ids: true,
			smart_punctuation: true,
			components: '#lib/markdown.ts',
			plugins: [
				callouts(),
				tabs(),
				toc(),
				page_data(),
				anchors({ position: 'append', attrs: { class: 'anchor' } })
			],
			text: { code_blocks: false }
		}),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// the default is the time of the build
			version: { name: '1' },
			adapter: adapter({ out: `build/${lite ? 'lite' : 'svelte'}` })
		})
	]
});
