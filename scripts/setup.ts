/**
 * Gets a fresh clone ready to run the suite. Uses nothing that has to be installed first.
 *
 *   npm run setup
 *   TEST_BROWSER=firefox npm run setup    with that engine for the browser suite as well
 */
import { execFile, execFileSync } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { get_browser } from '../harness/browsers.ts';
import { SITES } from '../realworld/run.ts';

const root = path.resolve(import.meta.dirname, '..');

const run = (command: string, args: string[], cwd = root) =>
	execFileSync(command, args, { cwd, stdio: 'inherit' });

// the Svelte checkout whose tests are run, at the commit this repo pins
run('git', ['submodule', 'update', '--init', '--depth', '1']);

run('npm', ['ci']);

// the app that the Vite plugin is tested in, which has a newer Vite than Svelte's suite
run('npm', ['ci'], path.join(root, 'vite/app'));

// the SvelteKit sites that `npm run test:unit` builds and uses, each an app of its own
await Promise.all(
	SITES.map((name) => promisify(execFile)('npm', ['ci'], { cwd: path.join(root, 'realworld', name) }))
);

// The runtime-browser suite runs in a headless browser. The sites always do so in Chromium
const browser = get_browser();

run('npx', ['playwright', 'install', 'chromium', '--only-shell']);
if (browser !== 'chromium') run('npx', ['playwright', 'install', browser]);
