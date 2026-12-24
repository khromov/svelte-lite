/**
 * The unit tests of the harness, the syntax check and the Vite plugin, the regression tests, and the
 * SvelteKit sites in realworld/: `npm run test:unit`. The Svelte suite under vendor/ has vitest.config.ts, and `npm run test`.
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['{check,harness,realworld,tests,vite}/*.test.ts'],
		// some of them build an app or start a dev server
		testTimeout: 30_000,
		hookTimeout: 30_000
	}
});
