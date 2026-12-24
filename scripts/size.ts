/**
 * Measures what the client runtime costs an app. Each scenario is a small app that is
 * compiled, bundled and minified the way a production build would (rollup with
 * tree-shaking, `DEV` off, terser), then gzipped.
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
import { RESULTS, get_impl } from '../harness/paths.ts';
import { measure, type Scenario, type Size } from './size/measure.ts';
// plain data modules, taken over from the size study of Svelte
import features from './size/features.mjs';
import realistic from './size/realistic.mjs';

const HEADLINE = [
	'static',
	'counter',
	'counter+hydrate',
	'each-keyed',
	'spread-attributes',
	'boundary-failed',
	'realistic-app',
	'realistic-app+transitions',
	'realistic-app+hydrate'
];

const impl = get_impl();

const args = process.argv.slice(2);
const named = args.filter((arg) => !arg.startsWith('--'));
const wanted = named.length > 0 ? named : args.includes('--all') ? null : HEADLINE;
const scenarios = ([...features, ...realistic] as Scenario[]).filter(
	(scenario) => scenario.name !== 'empty-entry' && (!wanted || wanted.includes(scenario.name))
);

const file = (which: string) => path.join(RESULTS, `size-${which}.json`);
const read = (which: string): Record<string, Size> => {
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

console.log(`${'scenario'.padEnd(width)}  ${'min'.padStart(7)}  ${'gzip'.padStart(7)}${impl === 'lite' ? '  vs Svelte (gzip)' : ''}`);

for (const scenario of scenarios) {
	let line = scenario.name.padEnd(width);

	try {
		const size = (results[scenario.name] = await measure(scenario));
		const svelte = reference[scenario.name];

		line += `  ${format(size.min).padStart(7)}  ${format(size.gzip).padStart(7)}`;

		if (svelte) {
			const change = ((size.gzip - svelte.gzip) / svelte.gzip) * 100;
			line += `  ${format(svelte.gzip).padStart(7)}  ${change > 0 ? '+' : ''}${change.toFixed(1)}%`;
		}
	} catch (error) {
		delete results[scenario.name];
		line += `  ${String((error as Error).message).split('\n')[0].slice(0, 90)}`;
	}

	console.log(line);
}

fs.mkdirSync(RESULTS, { recursive: true });
fs.writeFileSync(file(impl), JSON.stringify(results, null, '\t'));
