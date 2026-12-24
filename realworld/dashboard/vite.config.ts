import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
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
		tailwindcss(),
		plugin?.svelteLite(),
		sveltekit({
			compilerOptions: {
				// libraries too. Left to itself, Svelte compiles a component that uses no runes at all
				// (an icon, a hidden input: bits-ui, svelte-sonner and layerchart have some) in legacy
				// mode, which svelte-lite does not support
				runes: true
			},
			// the default is the time of the build
			version: { name: '1' },
			adapter: adapter({ out: `build/${lite ? 'lite' : 'svelte'}` })
		})
	]
});
