/**
 * Gets a fresh clone ready to run the suite. Uses nothing that has to be installed first.
 *
 *   bun run setup
 *   TEST_BROWSER=firefox bun run setup    with that engine for the browser suite as well
 */
import path from 'node:path';
import { $ } from 'bun';
import { get_browser } from '../harness/browsers.ts';
import { SITES } from '../realworld/run.ts';

const root = path.resolve(import.meta.dir, '..');

$.cwd(root);

// the Svelte checkout whose tests are run, at the commit this repo pins
await $`git submodule update --init --depth 1`;

await $`bun install --frozen-lockfile`;

// the app that the Vite plugin is tested in, which has a newer Vite than Svelte's suite
await $`bun install --frozen-lockfile`.cwd(path.join(root, 'vite/app'));

// the sites that `bun test realworld` builds and uses, each an app of its own
await Promise.all(
	SITES.map((name) => $`bun install --frozen-lockfile`.cwd(path.join(root, 'realworld', name)).quiet())
);

// The runtime-browser suite runs in a headless browser. The sites always do so in Chromium
const browser = get_browser();

await $`bunx playwright install chromium --only-shell`;
if (browser !== 'chromium') await $`bunx playwright install ${browser}`;
