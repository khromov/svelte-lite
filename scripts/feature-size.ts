/**
 * Measures what each feature of Svelte adds to a bundle, with Svelte and with svelte-lite, and
 * writes the result to FEATURE_SIZE_TABLE.md, and what was measured to FEATURES_TABLE.md.
 *
 *   npm run size:features
 *
 * The features are in `scripts/size/table.ts`. Everything is built from scratch each time, in a
 * few processes at once, and `.results/feature-sizes.json` has the details of each build.
 */
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { RESULTS, ROOT, UPSTREAM_PKG, type Impl } from '../harness/paths.ts';
import type { Build, Scenario, Size } from './size/measure.ts';
import { FLOOR, GROUPS, TOGETHER, type Feature } from './size/table.ts';

type Result = Build | { error: string };

const IMPLS: Impl[] = ['upstream', 'lite'];

/** The same page is measured once, however many features are compared with it */
const key = ({ files, entry, compilerOptions }: Scenario) => JSON.stringify([files, entry, compilerOptions]);

const features = GROUPS.flatMap((group) => group.features);
const { once, twice, all, none } = TOGETHER;
const shared_pages = [...FLOOR.map((step) => step.scenario), once, twice, all, none];
const scenarios = [
	...new Map([...shared_pages, ...features.flatMap((f) => [f.without, f.with])].map((scenario) => [key(scenario), scenario])).values()
];

// a child process: measures every nth page
if (process.argv[2] === '--part') {
	const [part, parts] = process.argv.slice(3).map(Number);
	const { build } = await import('./size/measure.ts');
	const results: Record<string, Result> = {};

	for (const scenario of scenarios.filter((_, i) => i % parts === part)) {
		try {
			results[key(scenario)] = await build(scenario);
		} catch (error) {
			results[key(scenario)] = { error: String((error as Error).message).split('\n')[0] };
		}
	}

	// not before all of it is written, which takes a while when the pipe is full
	await new Promise((resolve) => process.stdout.write(JSON.stringify(results), resolve));
	process.exit();
}

async function measure_all(impl: Impl, parts: number): Promise<Record<string, Result>> {
	const results = await Promise.all(
		Array.from({ length: parts }, async (_, part) => {
			const { stdout } = await promisify(execFile)(process.execPath, [import.meta.filename, '--part', String(part), String(parts)], {
				env: { ...process.env, SVELTE_IMPL: impl },
				maxBuffer: Infinity
			});
			return JSON.parse(stdout) as Record<string, Result>;
		})
	);

	return Object.assign({}, ...results);
}

// each implementation gets a third of the cores, and four processes at most
const parts = Math.max(1, Math.min(4, Math.floor(os.availableParallelism() / 3)));
const [upstream, lite] = await Promise.all(IMPLS.map((impl) => measure_all(impl, parts)));
const measured: Record<Impl, Record<string, Result>> = { upstream, lite };

// all of them at once, before anything is worked out
const needed: Record<Impl, Feature[]> = { upstream: features, lite: GROUPS.filter((group) => !group.unsupported).flatMap((group) => group.features) };
const broken = IMPLS.flatMap((impl) =>
	[...shared_pages, ...needed[impl].flatMap((feature) => [feature.without, feature.with])].flatMap((scenario) => {
		const result = measured[impl][key(scenario)];
		return 'error' in result ? [`${scenario.name}, with ${impl}: ${result.error}`] : [];
	})
);
const working = GROUPS.filter((group) => group.unsupported)
	.flatMap((group) => group.features)
	.filter((feature) => !('error' in measured.lite[key(feature.with)]));
broken.push(...working.map(({ name }) => `${name} is listed as left out of svelte-lite, but builds`));

if (broken.length > 0) {
	console.error(`Not as expected:\n${broken.join('\n')}`);
	process.exit(1);
}

function built(impl: Impl, scenario: Scenario): Build {
	const result = measured[impl][key(scenario)];
	if ('error' in result) throw new Error(result.error);
	return result;
}

/** What the feature adds */
function cost(impl: Impl, feature: Feature): Size {
	const a = built(impl, feature.with);
	const b = built(impl, feature.without);
	return { min: a.min - b.min, gzip: a.gzip - b.gzip };
}

/** The large parts of svelte-lite that several features share */
const SHARED = {
	proxy: 'src/internal/client/proxy.ts#proxy',
	derived: 'src/internal/client/reactivity/deriveds.ts#derived'
};

/** The ones that this feature is charged for, because the page without it has no use for them */
const includes = (feature: Feature) =>
	Object.entries(SHARED)
		.filter(([, id]) => built('lite', feature.with).kept.includes(id) && !built('lite', feature.without).kept.includes(id))
		.map(([name]) => name)
		.join(', ');

const n = (value: number) => value.toLocaleString('en-US').replace('-', '−');
const cells = (size: Size) => `${n(size.min)} | ${n(size.gzip)}`;
const row = (...values: string[]) => `| ${values.join(' | ')} |`;

const git = (...args: string[]) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
const version = JSON.parse(fs.readFileSync(path.join(UPSTREAM_PKG, 'package.json'), 'utf8')).version;
const changed = git('status', '--porcelain', '--', 'src') !== '';
// the last one that changed the runtime: `HEAD` can be a commit of a branch that is gone once it is merged
const commit = git('log', '-1', '--format=%h', '--', 'src') + (changed ? ', with uncommitted changes in `src/`' : '');

// ---------------------------------------------------------------- FEATURE_SIZE_TABLE.md

const HEAD = `| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip |
| --- | ---: | ---: | ---: | ---: |`;

const feature_rows = (features: Feature[]) => `| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
${features.map((feature) => row(feature.name, cells(cost('upstream', feature)), cells(cost('lite', feature)), includes(feature))).join('\n')}`;

const unsupported_rows = (features: Feature[]) => `| | Svelte, min | Svelte, gzip |
| --- | ---: | ---: |
${features.map((feature) => row(feature.name, cells(cost('upstream', feature)))).join('\n')}`;

const by_name = new Map(features.map((feature) => [feature.name, feature]));
const total = (impl: Impl, scenario: Scenario) => built(impl, scenario).gzip;
const second = (impl: Impl) => n(total(impl, twice) - total(impl, once));
const sum = (impl: Impl) => n(TOGETHER.parts.reduce((sum, name) => sum + cost(impl, by_name.get(name)!).gzip, 0));
const together = (impl: Impl) => n(total(impl, all) - total(impl, none));

/** What a feature is a form of: `{#each}` with a key and `{#each}` with an index are one feature here */
const kind = ({ name }: Feature) => (name.includes('counts as a spread') ? '`{...spread}`' : name.split(', on top of')[0].match(/`[^`]+`/)?.[0] ?? name).replace(/^`(transition|in|out):.*/, 'transition');
const largest = [...needed.lite]
	.sort((a, b) => cost('lite', b).gzip - cost('lite', a).gzip)
	.filter((feature, i, all) => all.findIndex((other) => kind(other) === kind(feature)) === i)
	.slice(0, 10);

const shared_cost = (name: string) => n(cost('lite', by_name.get(name)!).gzip);

const LEFT_OUT = 'svelte-lite [does not support](README.md#what-is-left-out) any of these.';

const GENERATED = '<!-- Written by `npm run size:features`. Change scripts/feature-size.ts or scripts/size/table.ts instead -->';

const sizes = `${GENERATED}

# What each feature costs in the bundle

How many bytes of JavaScript a production bundle grows by when an app starts to use a feature: with Svelte
${version}, and with svelte-lite at ${commit}. \`npm run size:features\` measures it again.

Each feature is measured with two pages that are the same except for the feature. Both are built
like \`npm run size\` does it (rollup with tree-shaking, \`DEV\` off, terser, gzip), and the table has
the difference. [FEATURES_TABLE.md](FEATURES_TABLE.md) has the two pages of each feature.

- **min** is minified, **gzip** is minified and gzipped. Both are in bytes.
- **includes** is about svelte-lite, and names the two large parts that features share, if the row
  is charged for them: the **proxy** that makes objects reactive (${shared_cost('`$state` with an object or array')} B gzip) and **derived**, the code
  behind \`$derived\` (${shared_cost('`$derived`')} B). An app that has them already pays that much less for the feature. In
  Svelte the page that features are added to has both.
- **The costs do not add up.** Features share code, and the first one that needs it is charged for
  all of it. \`{#if}\`, \`{#key}\`, \`{#await}\` and \`<svelte:element>\` come to ${sum('upstream')} B in Svelte and
  ${sum('lite')} B in svelte-lite when the rows are added up, and to ${together('upstream')} B and ${together('lite')} B on one page (gzip).
- **It is the price of the first use.** A second \`{#if}\` on the page adds ${second('upstream')} B in Svelte and
  ${second('lite')} B in svelte-lite (gzip), for the code that the compiler writes for it.
- **A low number does not mean that a feature is small.** Its code can be in every app already, which
  is common in Svelte: \`$derived\` is nearly free there because the page without it has the code as
  well. The first table shows what that page weighs.
- A few bytes up or down in the gzip columns mean nothing. Gzip packs the rest of the bundle a
  little better or worse with other code next to it, so a feature can even come out below 0.

## The page that features are added to

These are the sizes of whole bundles, each page with a little more than the one before.

${HEAD}
${FLOOR.map(({ name, scenario }) => row(name, cells(built('upstream', scenario)), cells(built('lite', scenario)))).join('\n')}

The jumps at the end are the state proxy, the code that makes objects reactive. In Svelte only a
page that hardly assigns to state goes without it. The page that features are added to has it
already, so \`$state\` with an object is nearly free on top. In svelte-lite it comes with \`$state\`
with an object, or with an assignment of something that may be one as far as the compiler can tell,
which is the last row.

## The ten most expensive features of svelte-lite

Of features that come in several forms, the most expensive one.

${feature_rows(largest)}

${GROUPS.map(
	(group) => `## ${group.title}

${group.intro ? `${group.intro}\n\n` : ''}${group.unsupported ? `${LEFT_OUT}\n\n${unsupported_rows(group.features)}` : feature_rows(group.features)}`
).join('\n\n')}

## Not measured

- Custom renderers (\`svelte/renderer\`): they replace the DOM that every page here renders to.
- What only exists in dev, such as HMR, and what only runs on the server.
- The options of \`mount\`, \`hydrate\` and \`unmount\`, and syntax that does not reach the bundle, such
  as \`<script module>\`.
- \`svelte/action\` and \`svelte/elements\`, which are only types.
`;

// ---------------------------------------------------------------- FEATURES_TABLE.md

/** The functions of the runtime that a page calls, and what it imports from Svelte */
function calls(scenario: Scenario): Set<string> {
	const code = Object.values(built('upstream', scenario).compiled).join('\n');
	const names = [...code.matchAll(/\$\.(\w+)/g)].map((match) => `$.${match[1]}`);

	const imported = [...code.matchAll(/import\s*(?:(?:\{([^}]*)\}|\* as \w+)\s*from\s*)?'(svelte(?:\/[\w/-]+)?)'/g)].flatMap(([, list, from]) =>
		list ? list.split(',').map((name) => name.trim().split(' as ')[0]) : [from]
	);

	return new Set([...names, ...imported]);
}

const code = (text: string) => `\`${text.replaceAll('|', '\\|')}\``;
const lines = (texts: string[]) => texts.map(code).join('<br>') || 'nothing';

const list = `${GENERATED}

# The features of Svelte, and how each one is measured

The worksheet of [FEATURE_SIZE_TABLE.md](FEATURE_SIZE_TABLE.md), which has the sizes: ${features.length} features of
Svelte ${version}, each with the page that uses it and the page that it is compared with. The size of the
feature is the difference between the two.

What is shown goes into this page, scripts below \`setup()\` and markup at the end:

\`\`\`svelte
<script>
	import { setup } from './setup.js';
	let count = $state(0);
	setup();
</script>
<button onclick={() => count++}>{count}</button>
<button onclick={() => (count = count * 2)}>double</button>
\`\`\`

It is \`App.svelte\`, and mounted with \`mount(App, { target: document.body })\` unless a row shows
something else. Pages in legacy mode have \`let count = 0\` instead. "Nothing" means the page as it is.

**What it calls** is what the compiled page needs of Svelte's runtime that the other one does not:
functions of \`svelte/internal/client\` (\`$\`), and imports from \`svelte\`. If it is empty, the feature
is compiled to plain JavaScript or to functions that the other page calls too.

**svelte-lite** says whether the feature is in it. [README.md](README.md#what-is-supported) lists where one that is
behaves differently.

${GROUPS.map(
	(group) => `## ${group.title}

${group.intro ? `${group.intro}\n\n` : ''}| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
${group.features
	.map((feature) => {
		const without = calls(feature.without);
		const extra = [...calls(feature.with)].filter((name) => !without.has(name));
		return row(feature.name, lines(feature.shown.with), lines(feature.shown.without), extra.map(code).join(', '), group.unsupported ? '❌' : '✅');
	})
	.join('\n')}`
).join('\n\n')}
`;

// everything is known by now, so a feature that fails leaves the files as they were
fs.writeFileSync(path.join(ROOT, 'FEATURE_SIZE_TABLE.md'), sizes);
fs.writeFileSync(path.join(ROOT, 'FEATURES_TABLE.md'), list);
fs.mkdirSync(RESULTS, { recursive: true });
fs.writeFileSync(
	path.join(RESULTS, 'feature-sizes.json'),
	JSON.stringify(
		features.map((feature) => ({
			name: feature.name,
			...Object.fromEntries(
				IMPLS.map((impl) => {
					if (!needed[impl].includes(feature)) return [impl, null];
					const without = new Set(built(impl, feature.without).kept);
					return [impl, { ...cost(impl, feature), brings: built(impl, feature.with).kept.filter((id) => !without.has(id)) }];
				})
			)
		})),
		null,
		'\t'
	)
);

console.log(`${features.length} features, ${scenarios.length} pages: see FEATURE_SIZE_TABLE.md and FEATURES_TABLE.md`);
