/**
 * Measures what the client runtime costs an app. Each scenario is a small app that is
 * compiled, built for production with `DEV` off and gzipped. It is built twice, see
 * prod/bundle.ts: by rollup and terser, and by rolldown and oxc, which is what Vite 8 ships.
 * A flag that folds in one does not have to fold in the other, so a change that is meant to
 * save bytes has to show in both.
 *
 *   npm run size                       the headline scenarios
 *   npm run size -- --all              all of them (about 140)
 *   npm run size counter each-keyed    the ones named
 *   SVELTE_IMPL=upstream npm run size  the same for Svelte itself, as the reference
 *
 * Results go to `.results/size-<impl>.json`. Measuring svelte-lite shows the difference to
 * Svelte for every scenario that has been measured for both.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { RESULTS, UPSTREAM_PKG, get_impl } from '../harness/paths.ts';
import { BUNDLERS, build, production, type Bundler } from './prod/bundle.ts';
import { ENTRY, app, scenarios as all, type Scenario } from './size/app.ts';

interface Size {
	min: number;
	gzip: number;
}

const HEADLINE = [
	'static',
	'counter',
	'counter+hydrate',
	'each-keyed',
	'spread-attributes',
	'boundary-failed',
	'realistic-app',
	'realistic-app+transitions',
	'realistic-app+hydrate',
	'kitchen-sink'
];

const impl = get_impl();
const runtime = production(impl);

const compiler = await import(
	impl === 'lite' ? '../src/compiler/index.ts' : path.join(UPSTREAM_PKG, 'src/compiler/index.js')
);

async function measure(scenario: Scenario, bundler: Bundler): Promise<Size> {
	const code = await build(bundler, ENTRY, [app(scenario, compiler), runtime]);

	return {
		min: Buffer.byteLength(code),
		gzip: zlib.gzipSync(code, { level: 9 }).length
	};
}

type Sizes = Partial<Record<Bundler, Size>>;

const args = process.argv.slice(2);
const named = args.filter((arg) => !arg.startsWith('--'));
const wanted = named.length > 0 ? named : args.includes('--all') ? null : HEADLINE;
const scenarios = all.filter((scenario) => !wanted || wanted.includes(scenario.name));

const file = (which: string) => path.join(RESULTS, `size-${which}.json`);
const read = (which: string): Record<string, Sizes> => {
	try {
		return JSON.parse(fs.readFileSync(file(which), 'utf8'));
	} catch {
		return {};
	}
};

const results = read(impl);
const reference = impl === 'lite' ? read('upstream') : {};
const format = (n: number) => n.toLocaleString('en-US');
const width = Math.max(...scenarios.map((scenario) => scenario.name.length));
const bundlers = Object.keys(BUNDLERS) as Bundler[];

/** The columns of one bundler: minified, gzipped, and for svelte-lite what Svelte has and the change */
const COLUMNS = impl === 'lite' ? ['min', 'gzip', 'Svelte', 'change'] : ['min', 'gzip'];
const cells = (values: string[]) => values.map((value) => `  ${value.padStart(7)}`).join('');
const group = cells(COLUMNS).length;

console.log(' '.repeat(width) + bundlers.map((bundler) => `  ${BUNDLERS[bundler].padStart(group - 2)}`).join(''));
console.log('scenario'.padEnd(width) + bundlers.map(() => cells(COLUMNS)).join(''));

for (const scenario of scenarios) {
	let line = scenario.name.padEnd(width);
	const sizes: Sizes = (results[scenario.name] = {});

	for (const bundler of bundlers) {
		try {
			const size = (sizes[bundler] = await measure(scenario, bundler));
			const svelte = reference[scenario.name]?.[bundler];
			const values = [format(size.min), format(size.gzip)];

			if (impl === 'lite') {
				const change = svelte && ((size.gzip - svelte.gzip) / svelte.gzip) * 100;
				values.push(svelte ? format(svelte.gzip) : '', change ? `${change > 0 ? '+' : ''}${change.toFixed(1)}%` : '');
			}

			line += cells(values);
		} catch (error) {
			line += `  ${String((error as Error).message).split('\n')[0].slice(0, group - 2).padEnd(group - 2)}`;
		}
	}

	if (Object.keys(sizes).length === 0) delete results[scenario.name];

	console.log(line);
}

fs.mkdirSync(RESULTS, { recursive: true });
fs.writeFileSync(file(impl), JSON.stringify(results, null, '\t'));
