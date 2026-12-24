/**
 * Gets a fresh clone ready to run the suite. Uses nothing that has to be installed first.
 *
 *   npm run setup
 *   TEST_BROWSER=firefox npm run setup    with that engine for the browser suite, not Chromium
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { get_browser } from '../harness/browsers.ts';

const root = path.resolve(import.meta.dirname, '..');

const run = (command: string, args: string[], cwd = root) =>
	execFileSync(command, args, { cwd, stdio: 'inherit' });

// the Svelte checkout whose tests are run, at the commit this repo pins
run('git', ['submodule', 'update', '--init', '--depth', '1']);

run('npm', ['ci']);

// the app that the Vite plugin is tested in, which has a newer Vite than Svelte's suite
run('npm', ['ci'], path.join(root, 'vite/app'));

// the runtime-browser suite runs in a headless browser
const browser = get_browser();
const flags = browser === 'chromium' ? ['--only-shell'] : [];

run('npx', ['playwright', 'install', browser, ...flags]);
