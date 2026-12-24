/**
 * Runs the Svelte suite through vitest. Arguments are passed on.
 *
 * vitest fails when any test fails. Against svelte-lite, tests that scope.json puts
 * out of scope are expected to, so this goes by what the reporter counted instead. That
 * includes tests that should have run and did not. In another engine than Chromium, some tests
 * fail against Svelte too, see harness/browsers.ts.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { get_browser } from '../harness/browsers.ts';
import { RESULTS, ROOT, get_impl } from '../harness/paths.ts';
import { run_passed } from '../harness/reporter.ts';

const last_run = path.join(RESULTS, 'last-run.json');
fs.rmSync(last_run, { force: true });

const { status, error } = spawnSync(
	path.join(ROOT, 'node_modules/.bin/vitest'),
	['run', ...process.argv.slice(2)],
	{ cwd: ROOT, stdio: 'inherit' }
);

// vitest did not start, which is not reported otherwise
if (error) throw error;

if ((get_impl() === 'lite' || get_browser() !== 'chromium') && fs.existsSync(last_run)) {
	process.exit(run_passed(JSON.parse(fs.readFileSync(last_run, 'utf8'))) ? 0 : 1);
}

// (null if a signal stopped it)
process.exit(status ?? 1);
