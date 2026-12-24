/**
 * What svelte-lite does to the size of the pages of a SvelteKit site.
 *
 *   node realworld/measure.ts <site>...      build, check and measure these (default: all)
 *   node realworld/measure.ts <site> --no-build
 *
 * Each directory here with a `site.ts` is a site. It is built twice, with Svelte's own client
 * runtime and with svelte-lite's, and nothing else differs (see its `vite.config.ts`). Then, for
 * both builds, on adapter-node's server and in headless Chromium:
 *
 * - every page in `pages` is opened cold, and everything that the browser fetches until the
 *   network is idle is counted: HTML, JavaScript, CSS, fonts, images, data. Text and TTF are counted
 *   gzipped (level 9), and also with brotli (level 11), whatever the server happened to do
 * - the DOM of each page after hydration has to be the same with both runtimes, apart from
 *   differences that the README of the repo describes
 * - the `flows` have to pass, without an error in the page or the console
 *
 * Results go to `results/<site>.json`, screenshots to `results/screens/`. Exits with 1 if a
 * build, a flow or the comparison of the DOM fails.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import zlib from 'node:zlib';
import { decode } from '@jridgewell/sourcemap-codec';
import { chromium } from 'playwright';
import {
	HERE,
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
	type Runtime
} from './run.ts';

interface Bytes {
	raw: number;
	gzip: number;
	brotli: number;
}
type Kind = 'html' | 'js' | 'css' | 'font' | 'image' | 'other';

const ROOT = path.resolve(HERE, '..');
const KINDS: Kind[] = ['html', 'js', 'css', 'font', 'image', 'other'];

const zero = (): Bytes => ({ raw: 0, gzip: 0, brotli: 0 });
const add = (a: Bytes, b: Bytes): Bytes => ({
	raw: a.raw + b.raw,
	gzip: a.gzip + b.gzip,
	brotli: a.brotli + b.brotli
});

const gzip = promisify<Buffer, zlib.ZlibOptions, Buffer>(zlib.gzip);
const brotli = promisify<Buffer, zlib.BrotliOptions, Buffer>(zlib.brotliCompress);

/** By content: most files are on several pages, and in both builds */
const measured = new Map<string, Promise<Bytes>>();

/**
 * Never with the synchronous functions of zlib: the flows run in this process at the same time, and
 * what a page shows for a moment only would go unnoticed
 */
function measure(body: Buffer, compressible: boolean): Promise<Bytes> {
	const raw = body.length;
	if (!compressible) return Promise.resolve({ raw, gzip: raw, brotli: raw });

	const key = createHash('sha256').update(body).digest('hex');
	let bytes = measured.get(key);
	if (!bytes) {
		bytes = Promise.all([
			gzip(body, { level: 9 }),
			brotli(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } })
		]).then(([gzip, brotli]) => ({ raw, gzip: gzip.length, brotli: brotli.length }));
		measured.set(key, bytes);
	}
	return bytes;
}

function kind_of(type: string): Kind {
	if (/html/.test(type)) return 'html';
	if (/javascript/.test(type)) return 'js';
	if (/css/.test(type)) return 'css';
	if (/font/.test(type)) return 'font';
	if (/^image\//.test(type)) return 'image';
	return 'other';
}

/** Where the bytes of the minified JavaScript come from, by source map */
const ORIGINS = ['Svelte runtime', 'SvelteKit', 'Libraries', 'App'] as const;
type Origin = (typeof ORIGINS)[number];

const mapped = new Map<string, Record<Origin, number>>();

/** Of one file of the client build. It is slow, so this is for when the flows are done, see `measure` */
function origins_of(dir: string, runtime: Runtime, file: string) {
	const built = path.join(dir, 'build', runtime, 'client', file);
	const known = mapped.get(built);
	if (known) return known;

	const result: Record<Origin, number> = { 'Svelte runtime': 0, SvelteKit: 0, Libraries: 0, App: 0 };
	mapped.set(built, result);
	if (!fs.existsSync(built + '.map')) return result;

	const lines = fs.readFileSync(built, 'utf8').split('\n');
	const map = JSON.parse(fs.readFileSync(built + '.map', 'utf8'));
	// sources are relative to where Vite wrote the file, before the adapter copied it
	const from = path.join(dir, '.svelte-kit/output/client', path.dirname(file));
	const sources = map.sources.map((source: string) => origin(path.resolve(from, source))) as Origin[];

	decode(map.mappings).forEach((segments, line) => {
		segments.forEach((segment, i) => {
			if (segment.length < 4) return;
			const end = segments[i + 1]?.[0] ?? lines[line].length;
			result[sources[segment[1]!]] += end - segment[0];
		});
	});

	return result;
}

function origins(dir: string, runtime: Runtime, files: string[]) {
	const all = files.map((file) => origins_of(dir, runtime, file));
	return Object.fromEntries(ORIGINS.map((name) => [name, all.reduce((sum, one) => sum + one[name], 0)]));
}

function origin(source: string): Origin {
	if (source.startsWith(path.join(ROOT, 'src') + path.sep)) return 'Svelte runtime';
	const pkg = /.*[\\/]node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)/.exec(source)?.[1];
	if (!pkg) return /[\\/]\.svelte-kit[\\/]/.test(source) ? 'SvelteKit' : 'App';
	// clsx and esm-env are what the runtime depends on
	if (pkg === 'svelte' || pkg === 'esm-env' || pkg === 'clsx') return 'Svelte runtime';
	if (pkg === '@sveltejs/kit' || pkg === 'devalue') return 'SvelteKit';
	return 'Libraries';
}

/** All JavaScript of the client build, whether a page loads it or not */
async function whole_app(dir: string, runtime: Runtime) {
	const client = path.join(dir, 'build', runtime, 'client/_app');
	const files = (fs.readdirSync(client, { recursive: true }) as string[])
		.filter((file) => file.endsWith('.js'))
		.map((file) => measure(fs.readFileSync(path.join(client, file)), true));
	return (await Promise.all(files)).reduce(add, zero());
}

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const percent = (before: number, after: number) => `${(((after - before) / before) * 100).toFixed(1)}%`;
const kb = (bytes: number) => (bytes / 1000).toFixed(1).padStart(7) + ' kB';

async function run(name: string, with_build: boolean) {
	// sites run at the same time, and each prints what it has at its end
	const output: string[] = [];
	const print = (line: string) => output.push(line);
	const dir = path.join(HERE, name);
	const site = await load(name);
	const problems: string[] = [];
	const documented: string[] = [];
	const written_differently: string[] = [];
	const doms = { svelte: [] as Dom[], lite: [] as Dom[] };
	// both runtimes are there from the start, for the order in the results to be always the same
	const pages = site.pages.map(({ label, path }) => ({ label, path, svelte: null, lite: null }) as any);
	const total: Record<Runtime, Bytes> = { svelte: zero(), lite: zero() };
	const screens = path.join(HERE, 'results/screens');

	print(`\n${site.title} (${name})`);
	fs.mkdirSync(screens, { recursive: true });

	if (with_build) await build(name, RUNTIMES);

	const browser = await chromium.launch();
	try {
		const measure_pages = async (runtime: Runtime, base: string) => {
			total[runtime] = await whole_app(dir, runtime);

			for (const [i, spec] of site.pages.entries()) {
				const { page, errors, close } = await visit(browser, base, spec);

				const fetched: Array<Promise<{ url: string; kind: Kind; bytes: Bytes } | null>> = [];
				page.on('response', (response) => {
					if (response.url().startsWith('data:') || response.status() >= 300) return;
					const type = response.headers()['content-type'] ?? '';
					const kind = kind_of(type);
					// WOFF is compressed as it is, TTF is not
					const text = kind === 'font' ? !/woff/.test(type) : kind !== 'image' || /svg/.test(type);
					fetched.push(
						response.body().then(
							async (body) => ({ url: response.url(), kind, bytes: await measure(body, text) }),
							() => (problems.push(`${runtime}: no body for ${response.url()}`), null)
						)
					);
				});

				const response = await page.goto(spec.path, { waitUntil: 'networkidle' });
				if (!response?.ok()) problems.push(`${runtime}: ${spec.path} is ${response?.status()}`);

				const resources = (await Promise.all(fetched)).filter((r) => r !== null);
				const kinds = Object.fromEntries(KINDS.map((kind) => [kind, zero()])) as Record<Kind, Bytes>;
				for (const { kind, bytes } of resources) kinds[kind] = add(kinds[kind], bytes);

				pages[i][runtime] = {
					total: Object.values(kinds).reduce(add, zero()),
					...kinds,
					js_files: resources.filter((r) => r.kind === 'js').map((r) => new URL(r.url).pathname)
				};

				doms[runtime][i] = await dom_of(page, base, site.volatile ?? []);
				await page.screenshot({ path: path.join(screens, `${name}-${slug(spec.label)}-${runtime}.png`) });

				for (const error of errors) problems.push(`${runtime}: ${spec.label}: ${error}`);
				await close();
			}
		};

		await Promise.all(
			RUNTIMES.flatMap((runtime) => [
				with_server(name, site, runtime, 0, (base) => measure_pages(runtime, base)),
				run_flows(name, site, runtime, browser, (flow) => {
					for (const problem of flow.problems) problems.push(`${runtime}: flow "${flow.name}": ${problem}`);
					if (flow.documented) documented.push(`flow "${flow.name}" fails: ${flow.documented}`);
				})
			])
		);
	} finally {
		await browser.close();
	}

	for (const page of pages) {
		for (const runtime of RUNTIMES) {
			const { js_files } = page[runtime];
			page[runtime].js_origins = origins(dir, runtime, js_files);
			page[runtime].js_files = js_files.length;
		}
	}

	for (const [i, { label }] of site.pages.entries()) {
		const result = compare(site, { svelte: doms.svelte[i], lite: doms.lite[i] });
		if (result.problem) problems.push(`${label}: ${result.problem}`);
		documented.push(...result.documented.map((why) => `${label}: ${why}`));
		if (result.styles_differ) written_differently.push(label);
	}

	print(`  ${'gzipped'.padEnd(26)}${'JavaScript'.padEnd(34)}whole page`);
	for (const page of pages) {
		const cell = (kind: string) => {
			const [a, b] = RUNTIMES.map((runtime) => page[runtime][kind].gzip);
			return `${kb(a)} → ${kb(b)} ${percent(a, b).padStart(7)}`;
		};
		print(`  ${page.label.padEnd(22)}${cell('js')}   ${cell('total')}`);
	}
	print(
		`  ${'all JavaScript'.padEnd(22)}${kb(total.svelte.gzip)} → ${kb(total.lite.gzip)} ${percent(total.svelte.gzip, total.lite.gzip).padStart(7)}`
	);
	print(`  ${site.flows.length} flows with each runtime, ${problems.length} problems`);
	for (const problem of problems) print(`    ${problem}`);
	for (const difference of documented.sort()) print(`  documented difference: ${difference}`);
	if (written_differently.length) print(`  the same styles, but written differently in \`style\`: ${written_differently.join(', ')}`);

	fs.writeFileSync(
		path.join(HERE, 'results', `${name}.json`),
		JSON.stringify(
			{ name, title: site.title, description: site.description, flows: site.flows.map((f) => f.name), problems, documented, written_differently, pages, all_js: total },
			null,
			'\t'
		) + '\n'
	);
	console.log(output.join('\n'));
	return problems.length === 0;
}

if (import.meta.main) {
	const args = process.argv.slice(2);
	const names = args.filter((arg) => !arg.startsWith('--'));
	const sites = names.length ? names : SITES;

	// Bun compresses a little differently, and the numbers have to be comparable
	if (process.versions.bun) throw new Error('Run this with Node: node realworld/measure.ts');

	const results = await Promise.all(
		sites.map((name) =>
			run(name, !args.includes('--no-build')).catch((error) => {
				console.log(`\n${name}\n  ${error.stack ?? error}`);
				return false;
			})
		)
	);
	process.exit(results.every(Boolean) ? 0 : 1);
}
