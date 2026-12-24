/**
 * Gets a fresh clone ready to run the suite. Uses nothing that has to be installed first.
 *
 *   bun run setup
 *   TEST_BROWSER=firefox bun run setup    with that engine for the browser suite, not Chromium
 */
import path from 'node:path';
import { $ } from 'bun';
import { get_browser } from '../harness/browsers.ts';

const root = path.resolve(import.meta.dir, '..');

$.cwd(root);

// the Svelte checkout whose tests are run, at the commit this repo pins
await $`git submodule update --init --depth 1`;

await $`bun install --frozen-lockfile`;

// the app that the Vite plugin is tested in, which has a newer Vite than Svelte's suite
await $`bun install --frozen-lockfile`.cwd(path.join(root, 'vite/app'));

// The runtime-browser suite runs in a headless browser. On a CI runner, what the browser itself
// needs has to be installed as well
const browser = get_browser();
const flags = [
	...(browser === 'chromium' ? ['--only-shell'] : []),
	...(process.env.CI ? ['--with-deps'] : [])
];

await $`bunx playwright install ${browser} ${flags}`;
