/**
 * The sites in this directory, and what is done with them: they are built with either runtime,
 * served by adapter-node's server and used in headless Chromium. `realworld.test.ts` tests them
 * with this, as a part of `npm run test:unit`, and `measure.ts` measures the size of their pages.
 */
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import type { Browser, Page } from 'playwright';

export interface Site {
	title: string;
	/** What kind of site it is and what it is built with, in one sentence */
	description: string;
	/**
	 * Of the production server, and different for every site. More servers run at the same time, on
	 * the ports 10, 20 and 30 up from it, and all of these again 100 up for svelte-lite. A flow gets
	 * paths, and no port
	 */
	port: number;
	/** Environment of the production server */
	env?: Record<string, string>;
	/** The pages to measure */
	pages: Array<{
		label: string;
		path: string;
		/** Brings about the cookies and localStorage that the page needs (signed in, a full cart) */
		before?: (page: Page) => Promise<void>;
	}>;
	/**
	 * What a visitor does. Each starts with a fresh browser context, and must not rely on what an
	 * earlier one did on the server: they are divided among several, which run at the same time
	 */
	flows: Array<{
		name: string;
		run: (page: Page) => Promise<void>;
		/**
		 * Set if the flow fails with svelte-lite because of something that README.md describes under
		 * "Behaviour that differs from Svelte", and says what. It has to fail then, and is reported
		 */
		fails_with_lite?: string;
	}>;
	/** Elements whose content may differ between two loads (a clock), left out of the comparison */
	volatile?: string[];
	/**
	 * Attributes that only svelte-lite leaves on an element, which README.md describes under
	 * "Behaviour that differs from Svelte". They are reported, but are not a problem. An attribute
	 * that both have, with another value, is one
	 */
	documented?: Array<{ why: string; element: string; attribute: string }>;
}

export type Runtime = 'svelte' | 'lite';

export const HERE = import.meta.dirname;
export const RUNTIMES: Runtime[] = ['svelte', 'lite'];

/**
 * `SLOW=6` makes the pages that many times slower, as on a small machine. A flow that does not wait
 * for what it needs fails then, with either runtime
 */
const SLOW = Number(process.env.SLOW ?? 1);

/** For everything a flow waits for */
const TIMEOUT = SLOW > 1 || process.env.CI ? 30_000 : 10_000;

/** How many servers share the flows of a site, for each runtime */
const GROUPS = 3;

/** The directories with a `site.ts`. `_template` is what a new one starts as */
export const SITES = fs
	.readdirSync(HERE)
	.filter((name) => name !== '_template' && fs.existsSync(path.join(HERE, name, 'site.ts')));

export async function load(name: string): Promise<Site> {
	if (!fs.existsSync(path.join(HERE, name, 'node_modules'))) {
		throw new Error(
			`realworld/${name} has no dependencies. Run \`npm run setup\`, or \`npm ci\` in realworld/${name}`
		);
	}
	return (await import(pathToFileURL(path.join(HERE, name, 'site.ts')).href)).default;
}

/**
 * The environment without what a test run adds to it. vitest sets NODE_ENV, with which Vite would
 * build for development, and VITEST, which vite-plugin-svelte looks at, besides those of Vite
 */
function clean_env() {
	const added = /^(NODE_ENV|VITEST.*|TEST|MODE|DEV|PROD|SSR|BASE_URL)$/;
	return Object.fromEntries(Object.entries(process.env).filter(([name]) => !added.test(name)));
}

export async function build(name: string, runtimes: Runtime[]) {
	const dir = path.join(HERE, name);

	// one after the other: both go through `.svelte-kit`
	for (const runtime of runtimes) {
		// what is left of an earlier build must not be used if this one fails
		fs.rmSync(path.join(dir, 'build', runtime), { recursive: true, force: true });

		await promisify(execFile)('npx', ['vite', 'build'], {
			cwd: dir,
			env: { ...clean_env(), RUNTIME: runtime },
			maxBuffer: 2 ** 26
		}).catch(({ stdout, stderr }) => {
			throw new Error(`The build of ${name} with ${runtime} failed:\n${stdout}\n${stderr}`);
		});
	}
}

/** Runs `use` with a server of its own, `n` being which of those that run at the same time */
export async function with_server(
	name: string,
	site: Site,
	runtime: Runtime,
	n: number,
	use: (base: string) => Promise<void>
) {
	const port = site.port + n * 10 + (runtime === 'lite' ? 100 : 0);
	const base = `http://localhost:${port}`;
	if (await fetch(base).catch(() => null)) throw new Error(`Something is already listening on ${base}`);

	const server = spawn('node', [path.join('build', runtime, 'index.js')], {
		cwd: path.join(HERE, name),
		env: { ...clean_env(), PORT: String(port), ORIGIN: base, ...site.env },
		stdio: ['ignore', 'pipe', 'pipe']
	});
	const ended = new Promise((resolve) => server.once('exit', resolve));
	let output = '';
	server.stdout.on('data', (data) => (output += data));
	server.stderr.on('data', (data) => (output += data));

	try {
		for (let i = 0; !(await fetch(base).catch(() => null)); i++) {
			if (server.exitCode !== null) throw new Error(`The server of ${name} ended:\n${output}`);
			if (i === 100) throw new Error(`No answer from ${base}:\n${output}`);
			await new Promise((resolve) => setTimeout(resolve, 100));
		}
		await use(base);
	} finally {
		server.kill();
		await ended;
	}
}

type State = Awaited<ReturnType<ReturnType<Page['context']>['storageState']>>;

/** A page in a context of its own, and the errors that turn up in it */
export async function open(browser: Browser, base: string, storageState?: State) {
	const context = await browser.newContext({
		baseURL: base,
		viewport: { width: 1280, height: 900 },
		storageState
	});
	context.setDefaultTimeout(TIMEOUT);
	const page = await context.newPage();
	if (SLOW > 1) {
		const session = await context.newCDPSession(page);
		await session.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
	}

	// When the network is idle the scripts are there, but a slow machine may still be hydrating with
	// them, and until that is done a click does nothing. (The limit is for Chromium on Linux, where
	// a page that has nothing to draw may never be called back)
	const goto = page.goto.bind(page);
	page.goto = async (url, options) => {
		const response = await goto(url, options);
		await page.evaluate(() => {
			const limit = { timeout: 500 };
			return new Promise((done) => requestIdleCallback(() => requestIdleCallback(done, limit), limit));
		});
		return response;
	};

	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(String(error.stack ?? error)));

	// Chromium logs every answer with a 4xx status as an error. For a form action that refuses its
	// input (`fail(400)`) and for a page that does not exist it is the right answer, and what the
	// visitor sees of it is for the flow to check. Anything else, and any 5xx, is a problem
	const may_refuse = new Set<string>();
	page.on('request', (request) => {
		if (request.method() !== 'GET' || request.isNavigationRequest()) may_refuse.add(request.url());
	});
	page.on('console', (message) => {
		const text = message.text();
		if (/^Failed to load resource: .* status of 4\d\d/.test(text) && may_refuse.has(message.location().url)) return;
		// (`Failed to hydrate` is a warning, after which everything is made anew and works)
		if (message.type() === 'error' || /hydrat/i.test(text)) errors.push(`${text} ${message.location().url}`);
	});
	return { page, errors, close: () => context.close() };
}

/** Opens a page of the site cold, in the state that it asks for */
export async function visit(browser: Browser, base: string, spec: Site['pages'][number]) {
	// in another context, of which only the cookies and localStorage are kept: a cold visit has
	// nothing in the browser's cache
	let state: State | undefined;
	if (spec.before) {
		const earlier = await open(browser, base);
		await spec.before(earlier.page);
		state = await earlier.page.context().storageState();
		await earlier.close();
	}
	return open(browser, base, state);
}

/**
 * The page as the user has it, without what is bound to differ: the port, hashes in names of files.
 * `same_styles` has every `style` attribute the way the browser writes it, `padding: 0px` for
 * `padding: 0`
 */
export async function dom_of(page: Page, base: string, volatile: string[]) {
	// once nothing changes anymore: a chart may be drawing itself
	let [before, now] = ['', await page.content()];
	for (let i = 0; i < 40 && before !== now; i++) {
		await page.waitForTimeout(250);
		[before, now] = [now, await page.content()];
	}

	const html = await page.evaluate((selectors) => {
		const body = document.body.cloneNode(true) as HTMLElement;
		for (const element of body.querySelectorAll(['script', ...selectors].join(','))) element.remove();
		const as_it_is = body.innerHTML;
		for (const element of body.querySelectorAll<HTMLElement>('[style]')) {
			element.setAttribute('style', element.style.cssText);
		}
		return [as_it_is, body.innerHTML];
	}, volatile);
	const [as_it_is, same_styles] = html.map((html) =>
		html
			.replaceAll(base, '')
			.replace(/<!--[\s\S]*?-->/g, '')
			.replace(/(\/_app\/immutable\/[^"')\s]*?)\.[\w-]{8}\./g, '$1.')
	);
	return { as_it_is, same_styles };
}

export type Dom = Awaited<ReturnType<typeof dom_of>>;

function first_difference(a: string, b: string) {
	let i = 0;
	while (i < a.length && a[i] === b[i]) i++;
	const cut = (text: string) => text.slice(Math.max(0, i - 80), i + 120).replace(/\s+/g, ' ');
	return `\n      svelte: …${cut(a)}…\n      lite:   …${cut(b)}…`;
}

/** Compares the DOM of a page with both runtimes */
export function compare(site: Site, { svelte, lite }: Record<Runtime, Dom>) {
	const documented: string[] = [];
	const a = svelte.same_styles;
	let b = lite.same_styles;

	for (const { why, element, attribute } of site.documented ?? []) {
		const tag = new RegExp(`<${element}(?=[\\s>])(?:[^>"]|"[^"]*")*>`, 'g');
		const extra = new RegExp(` ${attribute}="[^"]*"`);
		const tags = a.match(tag) ?? [];
		let i = 0;
		const without = b.replace(tag, (found) => {
			const other = tags[i++];
			return other === undefined || extra.test(other) ? found : found.replace(extra, '');
		});
		if (without !== b) documented.push(why);
		b = without;
	}

	const styles = (html: string) => (html.match(/ style="[^"]*"/g) ?? []).join();

	return {
		problem: a === b ? null : `the DOM differs${first_difference(a, b)}`,
		documented,
		/** Whether the same styles are written in another way */
		styles_differ: a === b && styles(svelte.as_it_is) !== styles(lite.as_it_is)
	};
}

export interface FlowResult {
	name: string;
	runtime: Runtime;
	/** What went wrong, including errors in the page and the console */
	problems: string[];
	/** The documented difference that made it fail, if that was to be expected */
	documented?: string;
}

/** Runs the flows of a site with one runtime, in groups that each have a server */
export async function run_flows(
	name: string,
	site: Site,
	runtime: Runtime,
	browser: Browser,
	report: (result: FlowResult) => void
) {
	const run_flow = async (flow: Site['flows'][number], base: string): Promise<FlowResult> => {
		const { page, errors, close } = await open(browser, base);
		const expected = runtime === 'lite' ? flow.fails_with_lite : undefined;
		const result: FlowResult = { name: flow.name, runtime, problems: errors };
		try {
			await flow.run(page);
			if (expected) errors.push(`passes, and is said to fail: ${expected}`);
		} catch (error: any) {
			if (expected) result.documented = expected;
			else errors.unshift(String(error?.stack ?? error));
		}
		await close();
		return result;
	};

	// all of them to their end, for no server to be left when one fails
	const groups = await Promise.allSettled(
		Array.from({ length: GROUPS }, (_, group) =>
			with_server(name, site, runtime, group + 1, async (base) => {
				for (const flow of site.flows.filter((_, i) => i % GROUPS === group)) {
					report(await run_flow(flow, base));
				}
			})
		)
	);
	for (const group of groups) if (group.status === 'rejected') throw group.reason;
}
