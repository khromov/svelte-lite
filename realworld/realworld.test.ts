/**
 * Whole SvelteKit sites on svelte-lite, as production builds in headless Chromium: what a visitor
 * does on them (the `flows` of each `site.ts`), and whether the DOM of their pages is the one that
 * Svelte makes. `SVELTE_IMPL=upstream` runs the same flows on Svelte itself.
 *
 *   bun test realworld
 *   SITE=shop bun test realworld                       one site (or several: SITE=shop,conduit)
 *   SITE=shop bun test realworld -t 'price range'      one flow, though the others run as well
 */
import { afterAll, describe, expect, test } from 'bun:test';
import os from 'node:os';
import { chromium } from 'playwright';
import { get_impl } from '../harness/paths.ts';
import {
	RUNTIMES,
	SITES,
	build,
	compare,
	dom_of,
	load,
	run_flows,
	visit,
	with_server,
	type Dom,
	type FlowResult,
	type Runtime,
	type Site
} from './run.ts';

const runtime: Runtime = get_impl() === 'upstream' ? 'svelte' : 'lite';

/** svelte-lite's DOM is compared with Svelte's, which is only there if Svelte's build is too */
const runtimes: Runtime[] = runtime === 'lite' ? RUNTIMES : ['svelte'];

const names = process.env.SITE ? process.env.SITE.split(',') : SITES;

for (const name of names) {
	if (!SITES.includes(name)) throw new Error(`SITE must be one of ${SITES.join(', ')}, got "${name}"`);
}

/** The first test of a site waits for its build, and for that of others if there are few cores */
const TIMEOUT = 10 * 60_000;

/** A build and the servers and pages of a site keep about four cores busy */
const AT_ONCE = Math.max(1, Math.floor(os.availableParallelism() / 4));

interface Outcome {
	flows: Map<string, FlowResult>;
	/** What is wrong with each page, by its label */
	pages: Map<string, string[]>;
	/** Why some of them are missing */
	error?: unknown;
}

async function use_site(name: string, site: Site): Promise<Outcome> {
	const outcome: Outcome = { flows: new Map(), pages: new Map() };
	const doms: Record<Runtime, Dom[]> = { svelte: [], lite: [] };
	const problems = site.pages.map((): string[] => []);
	const browser = await chromium.launch();

	const open_pages = (of: Runtime) =>
		with_server(name, site, of, 0, async (base) => {
			for (const [i, spec] of site.pages.entries()) {
				const { page, errors, close } = await visit(browser, base, spec);
				const response = await page.goto(spec.path, { waitUntil: 'networkidle' });
				if (!response?.ok()) problems[i].push(`${of}: the status is ${response?.status()}`);
				doms[of][i] = await dom_of(page, base, site.volatile ?? []);
				problems[i].push(...errors.map((error) => `${of}: ${error}`));
				await close();
			}
		});

	try {
		// all of them to their end, for no server to be left when one fails
		const results = await Promise.allSettled([
			...runtimes.map(open_pages),
			run_flows(name, site, runtime, browser, (result) => outcome.flows.set(result.name, result))
		]);
		outcome.error = results.find((result) => result.status === 'rejected')?.reason;
	} finally {
		await browser.close();
	}

	for (const [i, { label }] of site.pages.entries()) {
		if (runtimes.some((of) => !doms[of][i])) continue;
		const problem = runtime === 'lite' && compare(site, { svelte: doms.svelte[i], lite: doms.lite[i] }).problem;
		outcome.pages.set(label, problem ? [...problems[i], problem] : problems[i]);
	}

	return outcome;
}

const sites = new Map(await Promise.all(names.map(async (name) => [name, await load(name)] as const)));

let started: Map<string, { built: Promise<void>; outcome: Promise<Outcome> }> | undefined;

/** Starts with the first test that runs, and not if they are all filtered out */
function run(name: string) {
	if (!started) {
		started = new Map();
		const running: Promise<unknown>[] = [];

		for (const [i, [name, site]] of [...sites].entries()) {
			const built = Promise.resolve(running[i - AT_ONCE]).then(() => build(name, runtimes));
			const outcome = built.then(() => use_site(name, site));
			running.push(outcome.catch(() => {}));
			built.catch(() => {});
			started.set(name, { built, outcome });
		}
	}
	return started.get(name)!;
}

afterAll(async () => {
	await Promise.allSettled([...(started?.values() ?? [])].map(({ outcome }) => outcome));
});

/** What `pick` finds in the outcome. Only the first test of a site says why it was not built */
async function result_of<T>(name: string, pick: (outcome: Outcome) => T | undefined): Promise<T> {
	await run(name).built.catch(() => {
		throw new Error(`${name} was not built, see its first test`);
	});
	const outcome = await run(name).outcome;
	const found = pick(outcome);
	if (found === undefined) throw outcome.error ?? new Error('It did not run');
	return found;
}

describe.each([...sites])('%s', (name, site) => {
	test('is built', () => run(name).built, TIMEOUT);

	test.each(site.pages.map(({ label }) => label))(
		runtime === 'lite' ? 'page: %s has the DOM that Svelte makes' : 'page: %s',
		async (label) => {
			expect(await result_of(name, ({ pages }) => pages.get(label))).toEqual([]);
		},
		TIMEOUT
	);

	test.each(site.flows.map((flow) => flow.name))(
		'%s',
		async (flow) => {
			expect((await result_of(name, ({ flows }) => flows.get(flow))).problems).toEqual([]);
		},
		TIMEOUT
	);
});
