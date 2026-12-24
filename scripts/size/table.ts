/**
 * The features that `npm run size:features` measures. Each one is a page that uses the feature
 * and the same page without it, and the feature costs what the first is larger by. What the
 * sample has besides the feature (an element to put it on, a handler to change some state) is
 * on both, so that it is not counted.
 */
import type { Scenario } from './measure.ts';

/** Markup, or a script and markup, or that and whatever else the page needs */
type Part = string | [script: string, markup: string] | PartOptions;

interface PartOptions {
	script?: string;
	markup?: string;
	/** Other files of the app, by name */
	files?: Record<string, string>;
	entry?: string;
	/** Compiler options, besides `runes: true` */
	options?: Record<string, unknown>;
	/** What goes around the script and the markup. `null` for nothing: `markup` is the component */
	page?: ((script: string, markup: string) => string) | null;
}

export interface Feature {
	name: string;
	with: Scenario;
	without: Scenario;
	/** The two as a reader wants to see them, without the page around them */
	shown: { with: string[]; without: string[] };
}

export interface Group {
	title: string;
	/** Goes above the table: what the features are added to, if it is not the plain page */
	intro?: string;
	features: Feature[];
	/** svelte-lite leaves all of these out */
	unsupported: boolean;
}

/**
 * The page that features are added to. It has what about every app has: state that is changed in
 * place and assigned to, a text that shows it, two elements next to each other and event handlers.
 *
 * What is assigned must not be a constant. If `count = 0` is the only assignment, terser can work
 * out that Svelte never makes a proxy, and drops the code for it. The first feature that assigns
 * something else would then be charged for that, which is each `bind:`. The call is there for the same reason: the
 * compiler gives a component a context (`push` and `pop`) once its script calls something that it
 * does not know, which would be charged to every function that is imported from Svelte.
 */
const runes_page = (script: string, markup: string) =>
	`<script>
	import { setup } from './setup.js';
	let count = $state(0);
	setup();
	${script}
</script>
<button onclick={() => count++}>{count}</button>
<button onclick={() => (count = count * 2)}>double</button>
${markup}`;

const legacy_page = (script: string, markup: string) =>
	`<script>
	import { setup } from './setup.js';
	let count = 0;
	setup();
	${script}
</script>
<button onclick={() => count++}>{count}</button>
<button onclick={() => (count = count * 2)}>double</button>
${markup}`;

/** Svelte does not allow `on:click` and `onclick` in one component */
const on_page = (script: string, markup: string) => legacy_page(script, markup).replaceAll('onclick=', 'on:click=');

const SETUP = `export const setup = () => console.log('ready');`;

const ASYNC = { experimental: { async: true } };
const LEGACY = { runes: false };
const ELEMENT = { customElement: true };

const HYDRATE = `import { hydrate } from 'svelte'; import App from './App.svelte'; hydrate(App, { target: document.body });`;
const UNMOUNT = `import { mount, unmount } from 'svelte'; import App from './App.svelte'; const app = mount(App, { target: document.body }); document.onclick = () => unmount(app);`;
const MOUNT = `import { mount } from 'svelte'; import App from './App.svelte'; const app = mount(App, { target: document.body }); document.onclick = () => console.log(app);`;
const REGISTER = `import './App.svelte';`;

function normalize(part: Part, defaults: PartOptions): PartOptions {
	const own = typeof part === 'string' ? { markup: part } : Array.isArray(part) ? { script: part[0], markup: part[1] } : part;
	return { ...defaults, ...own };
}

function scenario(name: string, part: PartOptions): Scenario {
	const { script = '', markup = '', page = runes_page, files = {}, entry, options } = part;

	return {
		name,
		files: { ...files, 'setup.js': SETUP, 'App.svelte': page ? page(script, markup) : markup },
		entry,
		compilerOptions: { runes: true, ...options }
	};
}

function show({ script, markup, files, entry, options }: PartOptions): string[] {
	const one_line = (code: string) => code.replace(/\s+/g, ' ').trim();

	return [
		...(options ? [`compiler options: ${JSON.stringify(options)}`] : []),
		...(entry ? [one_line(entry)] : []),
		...(script ? [one_line(script)] : []),
		...(markup ? [one_line(markup)] : []),
		...Object.entries(files ?? {}).map(([name, code]) => `${name}: ${one_line(code)}`)
	];
}

/** Makes the features of a group. `defaults` is for both pages of each */
function group(title: string, intro: string | undefined, defaults: PartOptions, add: (feature: Add) => void, unsupported = false): Group {
	const features: Feature[] = [];

	add((name, with_part, without_part = '') => {
		const w = normalize(with_part, defaults);
		const o = normalize(without_part, defaults);

		features.push({
			name,
			with: scenario(name, w),
			without: scenario(name, o),
			shown: { with: show(w), without: show(o) }
		});
	});

	return { title, intro, features, unsupported };
}

type Add = (name: string, with_part: Part, without_part?: Part) => void;

const child = (script: string, markup: string) => ({ 'Child.svelte': script ? `<script>${script}</script>${markup}` : markup });

const CHILD = `import Child from './Child.svelte';`;

/** A child with a text that changes and does not come from a prop, for the pages without one */
const TEXT_CHILD = { script: CHILD, markup: `<Child />`, files: child(`let value = Math.random();`, `<p>{value}</p>`) };

/** Calls the function `f` of the script, so that it is not dropped */
const TICK = `<button onclick={f}>f</button>`;

/** A transition or an animation of the app's own, which the pages without one mention as well */
const OWN = `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`;
const USE_OWN = `<button onclick={own}>own</button>`;

const ITEMS = `let items = $state([{ id: 1 }, { id: 2 }]);`;
const ONE_ITEM = `<ul><li>{items[0].id}</li></ul>`;

/** Whole pages, each one with a little more than the one before */
export const FLOOR: Array<{ name: string; scenario: Scenario }> = [
	{ name: 'A static page: `mount` and `<h1>Hello</h1>`', markup: `<h1>Hello</h1>` },
	{ name: 'An event handler', markup: `<button onclick={() => console.log(1)}>Hello</button>` },
	{
		name: '`$state` with a number, changed with `count++` and shown in a text',
		markup: `<script>let count = $state(0);</script><button onclick={() => count++}>{count}</button>`
	},
	{
		name: 'A second button, with an assignment, `count = count * 2`, and a function call in the script. **This is the page that features are added to**',
		markup: runes_page('', '')
	},
	{
		name: 'An assignment of something that may be an object, `count = event.detail`',
		markup: runes_page('', `<button onclick={(event) => (count = event.detail)}>set</button>`)
	}
].map(({ name, markup }) => ({ name, scenario: scenario(name, { markup, page: null }) }));

export const GROUPS: Group[] = [
	group('Runes', undefined, {}, (feature) => {
		feature(
			'`$state` with an object or array',
			[`let o = $state({ a: 1 });`, `<button onclick={() => o.a++}>{o.a}</button>`],
			[`let o = { a: 1 };`, `<button onclick={() => o.a++}>{o.a}</button>`]
		);
		feature(
			'`$state` in a class field',
			[`class C { n = $state(0) } const c = new C();`, `<button onclick={() => c.n++}>{c.n}</button>`],
			[`class C { n = 0 } const c = new C();`, `<button onclick={() => c.n++}>{c.n}</button>`]
		);
		feature(
			'`$state.raw`',
			[`let o = $state.raw({ a: 1 });`, `<button onclick={() => (o = { a: 2 })}>{o.a}</button>`],
			[`let o = { a: 1 };`, `<button onclick={() => (o = { a: 2 })}>{o.a}</button>`]
		);
		feature(
			'`$state.deep(...)` as an expression',
			[`const make = () => $state.deep({ a: 1 }); const o = make();`, `<button onclick={() => o.a++}>{o.a}</button>`],
			[`const make = () => ({ a: 1 }); const o = make();`, `<button onclick={() => o.a++}>{o.a}</button>`]
		);
		feature(
			'`$state.snapshot`',
			`<button onclick={() => console.log($state.snapshot(count))}>log</button>`,
			`<button onclick={() => console.log(count)}>log</button>`
		);
		feature('`$state.eager` in markup', `<p>{$state.eager(count)}</p>`, `<p>{count}</p>`);
		feature(
			'`$state.eager` in a function',
			`<button onclick={() => console.log($state.eager(count))}>log</button>`,
			`<button onclick={() => console.log(count)}>log</button>`
		);
		feature('`$derived`', [`let d = $derived(count * 2);`, `<p>{d}</p>`], `<p>{count * 2}</p>`);
		feature(
			'`$derived.by`',
			[`let d = $derived.by(() => count * 2);`, `<p>{d}</p>`],
			`<p>{count * 2}</p>`
		);
		feature(
			'`$derived.deep`',
			[`let d = $derived.deep({ n: count });`, `<p>{d.n}</p>`],
			`<p>{count}</p>`
		);
		feature('`$effect`', [`$effect(() => { console.log(count); });`, ''], [`console.log(count);`, '']);
		feature('`$effect.pre`', [`$effect.pre(() => { console.log(count); });`, ''], [`console.log(count);`, '']);
		feature(
			'`$effect.root`',
			[`const f = $effect.root(() => { console.log(count); });`, TICK],
			[`const f = () => { console.log(count); };`, TICK]
		);
		feature('`$effect.tracking`', [`console.log($effect.tracking());`, ''], [`console.log(count);`, '']);
		feature('`$effect.pending`', `<p>{$effect.pending()}</p>`, `<p>{count}</p>`);
		feature('`$inspect`', [`$inspect(count);`, '']);
		feature('`$inspect(...).with`', [`$inspect(count).with(console.trace);`, '']);
		feature(
			'`$inspect.trace`',
			[`$effect(() => { $inspect.trace(); console.log(count); });`, ''],
			[`$effect(() => { console.log(count); });`, '']
		);
	}),

	group('Components and props', undefined, { script: CHILD }, (feature) => {
		const plain = { markup: `<Child />`, files: child('', `<p>x</p>`) };

		feature('A second component', plain, { script: '', markup: `<p>x</p>` });
		feature('`$props`', { markup: `<Child value={count} />`, files: child(`let { value } = $props();`, `<p>{value}</p>`) }, TEXT_CHILD);
		feature(
			'`$props` with a fallback that is a constant',
			{ markup: `<Child value={count} />`, files: child(`let { value = 5 } = $props();`, `<p>{value}</p>`) },
			TEXT_CHILD
		);
		feature(
			'`$props` with a fallback that is an object or a call',
			{ markup: `<Child value={count} />`, files: child(`let { value = [] } = $props();`, `<p>{value}</p>`) },
			TEXT_CHILD
		);
		feature(
			'`$props` with a rest element, `...rest`',
			{ markup: `<Child value={count} />`, files: child(`let { ...rest } = $props();`, `<button onclick={() => console.log(rest)}>x</button>`) },
			{ markup: `<Child />`, files: child('', `<button onclick={() => console.log(1)}>x</button>`) }
		);
		feature(
			'A function that a component exports',
			{ markup: `<Child />`, files: child(`export function f() { console.log(1); }`, `<button onclick={f}>x</button>`) },
			{ markup: `<Child />`, files: child(`function f() { console.log(1); }`, `<button onclick={f}>x</button>`) }
		);
		feature(
			'A prop that the component itself assigns to',
			{ markup: `<Child value={count} />`, files: child(`let { value } = $props();`, `<button onclick={() => value++}>{value}</button>`) },
			{ markup: `<Child />`, files: child(`let value = $state(0);`, `<button onclick={() => value++}>{value}</button>`) }
		);
		feature(
			'`$bindable` and `bind:value` on a component',
			{ markup: `<Child bind:value={count} />`, files: child(`let { value = $bindable() } = $props();`, `<button onclick={() => value++}>{value}</button>`) },
			{ markup: `<Child />`, files: child(`let value = $state(0);`, `<button onclick={() => value++}>{value}</button>`) }
		);
		feature('`$props.id`', { script: `const id = $props.id();`, markup: `<p>{id}</p>` }, { script: '', markup: `<p>{count}</p>` });
		feature(
			'`{...props}` on a component',
			{ script: `${CHILD} let o = $state({ value: 1 });`, markup: `<Child {...o} />`, files: child(`let { value } = $props();`, `<p>{value}</p>`) },
			{ script: `${CHILD} let o = $state({ value: 1 });`, markup: `<Child value={o.value} />`, files: child(`let { value } = $props();`, `<p>{value}</p>`) }
		);
		feature(
			'A component that is state, `<C />`',
			{ script: `${CHILD} let C = $state.raw(Child);`, markup: `<C /><button onclick={() => (C = null)}>x</button>`, files: plain.files },
			{ script: `${CHILD} let C = $state.raw(Child);`, markup: `<Child /><button onclick={() => (C = null)}>x</button>`, files: plain.files }
		);
		feature('`--css-prop` on a component', { markup: `<Child --color="red" />`, files: plain.files }, plain);
	}),

	group('Blocks and tags', undefined, {}, (feature) => {
		feature('`{#if}`', `{#if count}<p>x</p>{/if}`, `<p>x</p>`);
		feature(
			'`{#if}` with `{:else if}` and `{:else}`',
			`{#if count > 2}<p>x</p>{:else if count}<p>y</p>{:else}<p>z</p>{/if}`,
			`<p>x</p><p>y</p><p>z</p>`
		);
		feature('`{#each}`', [ITEMS, `<ul>{#each items as item}<li>{item.id}</li>{/each}</ul>`], [ITEMS, ONE_ITEM]);
		feature('`{#each}` with an index', [ITEMS, `<ul>{#each items as item, i}<li>{item.id}{i}</li>{/each}</ul>`], [ITEMS, ONE_ITEM]);
		feature('`{#each}` with a key', [ITEMS, `<ul>{#each items as item (item.id)}<li>{item.id}</li>{/each}</ul>`], [ITEMS, ONE_ITEM]);
		feature(
			'`{#each}` with `{:else}`',
			[ITEMS, `<ul>{#each items as item}<li>{item.id}</li>{:else}<li>x</li>{/each}</ul>`],
			[ITEMS, `<ul><li>{items[0].id}</li><li>x</li></ul>`]
		);
		feature('`{#key}`', `{#key count}<p>x</p>{/key}`, `<p>x</p>`);
		feature(
			'`{#await}` with `{:then}` and `{:catch}`',
			[`const p = Promise.resolve(1);`, `{#await p}<p>x</p>{:then v}<p>{v}</p>{:catch e}<p>{e}</p>{/await}`],
			[`const p = Promise.resolve(1); p.then(console.log);`, `<p>x</p><p>{count}</p><p>{count}</p>`]
		);
		feature('`{#snippet}` and `{@render}` in the same component', `{#snippet s(n)}<p>{n}</p>{/snippet}{@render s(count)}`, `<p>{count}</p>`);
		feature(
			'`{@render children?.()}` in a component',
			{ script: CHILD, markup: `<Child><b>x</b></Child>`, files: child(`let { children } = $props();`, `<p>{@render children?.()}</p>`) },
			{ script: CHILD, markup: `<Child />`, files: child('', `<p><b>x</b></p>`) }
		);
		feature('`{@html}`', `<div>{@html count}</div>`, `<div>{count}</div>`);
		feature('`{const ...}`', `<div>{const n = count * 2}{n}</div>`, `<div>{count * 2}</div>`);
		feature('`{let ...}` with `$state`', `<div>{let n = $state(0)}<button onclick={() => n++}>{n}</button></div>`, [
			`let n = $state(0);`,
			`<div><button onclick={() => n++}>{n}</button></div>`
		]);
		feature('`{@const}`', `{#if count}{@const n = count * 2}<p>{n}</p>{/if}`, `{#if count}<p>{count * 2}</p>{/if}`);
		feature('`{@debug}`', `{@debug count}`);
	}),

	group('Elements and attributes', undefined, {}, (feature) => {
		feature('A text that changes, `{count}`', `<p>{count}</p>`, `<p>x</p>`);
		feature('A text with a function call in it, `{f()}`', [`const f = () => count;`, `<p>{f()}</p>${TICK}`], [`const f = () => count;`, `<p>{count}</p>${TICK}`]);
		feature('An attribute that changes, `title={...}`', `<p title={count}>x</p>`, `<p>x</p>`);
		feature('A property that changes, `disabled={...}`', `<button disabled={count > 1}>x</button>`, `<button>x</button>`);
		feature(
			'`{...spread}`',
			[`let o = $state.raw({ title: 'x' });`, `<button {...o} onclick={() => (o = { title: 'y' })}>{o.title}</button>`],
			[`let o = $state.raw({ title: 'x' });`, `<button onclick={() => (o = { title: 'y' })}>{o.title}</button>`]
		);
		feature('A property or attribute of a custom element, `<my-tag title={...}>`', `<my-tag title={count}></my-tag>`, `<my-tag></my-tag>`);
		feature('`class="a {...}"`, which is always a string', `<p class="a {count}">x</p>`, `<p>x</p>`);
		feature('`class={...}`, which can be an object or array', `<p class={{ a: count }}>x</p>`, `<p>x</p>`);
		feature('`class:`', `<p class:a={count}>x</p>`, `<p>x</p>`);
		feature('`style={...}`', `<p style={count ? 'color: red' : ''}>x</p>`, `<p>x</p>`);
		feature('`style:`', `<p style:color={count ? 'red' : ''}>x</p>`, `<p>x</p>`);
		feature('`value={...}` on an `<input>`', `<input value={count} />`, `<input />`);
		feature('`checked={...}` on an `<input>`', `<input type="checkbox" checked={count > 1} />`, `<input type="checkbox" />`);
		feature('`value={...}` on a `<textarea>`', `<textarea value={count}></textarea>`, `<textarea></textarea>`);
		feature(
			'`value={...}` on a `<select>`',
			`<select value={count}><option value={1}>1</option></select>`,
			`<select><option value={1}>1</option></select>`
		);
		feature(
			'`defaultValue={...}` on an `<input>`',
			`<input defaultValue={count} />`,
			`<input />`
		);
		feature('`defaultChecked={...}` on an `<input>`', `<input type="checkbox" defaultChecked={count > 1} />`, `<input type="checkbox" />`);
		feature(
			'`defaultValue={...}` on a `<select>`',
			`<select defaultValue={count}><option value={1}>1</option></select>`,
			`<select><option value={1}>1</option></select>`
		);
		feature(
			'`<button>` with `<selectedcontent>` in a `<select>` (customizable select)',
			`<select><button><selectedcontent></selectedcontent></button><option>1</option></select>`,
			`<select><option>1</option></select>`
		);
		feature(
			'Elements in an `<option>` (customizable select)',
			`<select><option value={1}><b>{count}</b></option></select>`,
			`<select><option value={1}>{count}</option></select>`
		);
		feature('`autofocus`', `<input autofocus />`, `<input />`);
		feature('SVG in the markup around it', `<svg><circle r="1" /></svg>`, `<div><p></p></div>`);
		feature('SVG in a block inside the `<svg>`', `<svg>{#if count}<circle r="1" />{/if}</svg>`, `<div>{#if count}<p></p>{/if}</div>`);
		feature('MathML in a block inside the `<math>`', `<math>{#if count}<mi>x</mi>{/if}</math>`, `<div>{#if count}<p>x</p>{/if}</div>`);
		feature('`xlink:href={...}`', `<svg><use xlink:href={'#' + count} /></svg>`, `<svg><use /></svg>`);
		feature('`use:`', [`const act = (node) => {};`, `<p use:act>x</p>${TICK.replaceAll('f', 'act')}`], [`const act = (node) => {};`, `<p>x</p>${TICK.replaceAll('f', 'act')}`]);
		feature(
			'`use:` with a parameter',
			[`const act = (node, n) => {};`, `<p use:act={count}>x</p>${TICK.replaceAll('f', 'act')}`],
			[`const act = (node, n) => {};`, `<p>x</p>${TICK.replaceAll('f', 'act')}`]
		);
		feature('`{@attach}`', [`const act = (node) => {};`, `<p {@attach act}>x</p>${TICK.replaceAll('f', 'act')}`], [`const act = (node) => {};`, `<p>x</p>${TICK.replaceAll('f', 'act')}`]);
		feature('Scoped CSS in a file of its own. Only its class names in the JavaScript count here', `<p>x</p><style>p { color: red }</style>`, `<p>x</p>`);
		feature("Scoped CSS in the bundle, `css: 'injected'`", { markup: `<p>x</p><style>p { color: red }</style>`, options: { css: 'injected' } }, `<p>x</p>`);
	}),

	group('Events', undefined, {}, (feature) => {
		feature('Another `onclick={...}`', `<p onclick={() => count++}>x</p>`, `<p>x</p>`);
		feature('An event that Svelte does not delegate, `onscroll={...}`', `<p onscroll={() => count++}>x</p>`, `<p>x</p>`);
		feature('The capture phase, `onclickcapture={...}`', `<p onclickcapture={() => count++}>x</p>`, `<p>x</p>`);
		feature('`on` of `svelte/events`', [`import { on } from 'svelte/events'; on(document, 'click', () => count++);`, ''], [
			`document.addEventListener('click', () => count++);`,
			''
		]);
	}),

	group('Bindings', 'Where a row names several, the first one is measured. The others differ from it by about the length of their names. The rows with a proxy do not need it if the variable is `$state.raw` instead of `$state`, which makes them about 1,000 B smaller with svelte-lite (gzip). Two rows show that.', {}, (feature) => {
		// the state only exists for the binding, so the other page does not have it
		const bind = (name: string, state: string, w: string, o: string) => feature(name, [state, w], o);
		const media = (property: string, initial: string) =>
			bind(`\`bind:${property}\` on \`<video>\``, `let v = $state(${initial});`, `<video bind:${property}={v}></video>`, `<video></video>`);

		bind('`bind:value` on an `<input>`', `let v = $state('');`, `<input bind:value={v} />`, `<input />`);
		bind('`bind:value` on a number `<input>`', `let v = $state(0);`, `<input type="number" bind:value={v} />`, `<input type="number" />`);
		bind('`bind:value` on a `<textarea>`', `let v = $state('');`, `<textarea bind:value={v}></textarea>`, `<textarea></textarea>`);
		bind('`bind:value` on a `<select>`', `let v = $state('a');`, `<select bind:value={v}><option>a</option></select>`, `<select><option>a</option></select>`);
		bind('`bind:value` on a `<select multiple>`', `let v = $state(['a']);`, `<select multiple bind:value={v}><option>a</option></select>`, `<select multiple><option>a</option></select>`);
		feature(
			'A function binding, on top of `bind:value`',
			[`let v = $state('');`, `<input bind:value={() => v, (x) => (v = x.trim())} />`],
			[`let v = $state('');`, `<input bind:value={v} />`]
		);
		bind('`bind:checked`', `let v = $state(false);`, `<input type="checkbox" bind:checked={v} />`, `<input type="checkbox" />`);
		bind('`bind:indeterminate`', `let v = $state(false);`, `<input type="checkbox" bind:indeterminate={v} />`, `<input type="checkbox" />`);
		bind('`bind:group` with checkboxes', `let v = $state(['a']);`, `<input type="checkbox" value="a" bind:group={v} />`, `<input type="checkbox" value="a" />`);
		bind('`bind:group` with radio buttons', `let v = $state('a');`, `<input type="radio" value="a" bind:group={v} />`, `<input type="radio" value="a" />`);
		bind('`bind:files`', `let v = $state();`, `<input type="file" bind:files={v} />`, `<input type="file" />`);
		bind('`bind:open` on `<details>`', `let v = $state(false);`, `<details bind:open={v}></details>`, `<details></details>`);
		bind('`bind:this` on an element', `let v = $state();`, `<p bind:this={v}>x</p>`, `<p>x</p>`);
		feature(
			'`bind:this` on a component',
			{ script: `${CHILD} let v = $state();`, markup: `<Child bind:this={v} />`, files: child('', `<p>x</p>`) },
			{ script: CHILD, markup: `<Child />`, files: child('', `<p>x</p>`) }
		);
		feature(
			'`bind:this` on a component, with `$state.raw`',
			{ script: `${CHILD} let v = $state.raw();`, markup: `<Child bind:this={v} />`, files: child('', `<p>x</p>`) },
			{ script: CHILD, markup: `<Child />`, files: child('', `<p>x</p>`) }
		);
		bind('`bind:focused` on an element', `let v = $state(false);`, `<input bind:focused={v} />`, `<input />`);
		bind('`bind:innerHTML`, `bind:innerText`, `bind:textContent`', `let v = $state('');`, `<p contenteditable bind:innerHTML={v}></p>`, `<p contenteditable></p>`);
		bind('`bind:clientWidth`, `bind:clientHeight`, `bind:offsetWidth`, `bind:offsetHeight`', `let v = $state(0);`, `<p bind:clientWidth={v}>x</p>`, `<p>x</p>`);
		bind('`bind:contentRect`, `bind:contentBoxSize`, `bind:borderBoxSize`, `bind:devicePixelContentBoxSize`', `let v = $state();`, `<p bind:contentRect={v}>x</p>`, `<p>x</p>`);
		bind('`bind:naturalWidth`, `bind:naturalHeight` on `<img>`', `let v = $state(0);`, `<img alt="" bind:naturalWidth={v} />`, `<img alt="" />`);

		media('currentTime', '0');
		media('paused', 'true');
		media('volume', '1');
		media('muted', 'false');
		media('playbackRate', '1');
		media('buffered', '');
		media('played', '');
		media('seekable', '');
		media('seeking', 'false');
		media('ended', 'false');
		media('readyState', '0');
		media('duration', '0');
		bind('`bind:videoWidth`, `bind:videoHeight` on `<video>`', `let v = $state(0);`, `<video bind:videoWidth={v}></video>`, `<video></video>`);

		const special = (name: string, tag: string, property: string, initial = '') => bind(name, `let v = $state(${initial});`, `<svelte:${tag} bind:${property}={v} />`, '');

		special('`<svelte:window bind:innerWidth>`, `bind:innerHeight`, `bind:outerWidth`, `bind:outerHeight`', 'window', 'innerWidth', '0');
		bind('`<svelte:window bind:innerWidth>`, with `$state.raw`', `let v = $state.raw(0);`, `<svelte:window bind:innerWidth={v} />`, '');
		special('`<svelte:window bind:scrollY>`, `bind:scrollX`', 'window', 'scrollY', '0');
		special('`<svelte:window bind:online>`', 'window', 'online', 'true');
		special('`<svelte:window bind:devicePixelRatio>`', 'window', 'devicePixelRatio', '1');
		special('`<svelte:window bind:focused>`', 'window', 'focused', 'false');
		special('`<svelte:document bind:focused>`', 'document', 'focused', 'false');
		special('`<svelte:body bind:focused>`', 'body', 'focused', 'false');
		special('`<svelte:document bind:activeElement>`', 'document', 'activeElement');
		special('`<svelte:document bind:visibilityState>`, `bind:fullscreenElement`, `bind:pointerLockElement`', 'document', 'visibilityState');
	}),

	group('Transitions and animations', undefined, {}, (feature) => {
		const block = (attribute: string) => `{#if count}<p ${attribute}>x</p>{/if}${USE_OWN}`;
		const list = (attribute: string) => `<ul>{#each items as item (item.id)}<li ${attribute}>{item.id}</li>{/each}</ul>${USE_OWN}`;

		feature('`transition:` with a function of your own, on top of `{#if}`', [OWN, block('transition:own')], [OWN, block('')]);
		feature('`in:` alone, on top of `{#if}`', [OWN, block('in:own')], [OWN, block('')]);
		feature('`out:` alone, on top of `{#if}`', [OWN, block('out:own')], [OWN, block('')]);
		feature('`transition:own\\|global`, on top of `{#if}`', [OWN, block('transition:own|global')], [OWN, block('')]);
		feature('`animate:` with a function of your own, on top of `{#each}` with a key', [`${OWN} ${ITEMS}`, list('animate:own')], [`${OWN} ${ITEMS}`, list('')]);

		for (const name of ['fade', 'fly', 'slide', 'scale', 'blur']) {
			feature(
				`\`${name}\` of \`svelte/transition\`, on top of \`transition:\``,
				[`import { ${name} } from 'svelte/transition'; ${OWN}`, block(`transition:${name}`)],
				[OWN, block('transition:own')]
			);
		}

		const svg = (name: string) => `{#if count}<svg><path transition:${name} d="M0 0" /></svg>{/if}${USE_OWN}`;
		feature('`draw` of `svelte/transition`, on top of `transition:`', [`import { draw } from 'svelte/transition'; ${OWN}`, svg('draw')], [OWN, svg('own')]);
		feature(
			'`crossfade` of `svelte/transition`, on top of `in:` and `out:`',
			[`import { crossfade } from 'svelte/transition'; const [send, receive] = crossfade({}); ${OWN}`, block('in:send={{ key: 1 }} out:receive={{ key: 1 }}')],
			[OWN, block('in:own={{ key: 1 }} out:own={{ key: 1 }}')]
		);
		feature(
			'`flip` of `svelte/animate`, on top of `animate:`',
			[`import { flip } from 'svelte/animate'; ${OWN} ${ITEMS}`, list('animate:flip')],
			[`${OWN} ${ITEMS}`, list('animate:own')]
		);

		for (const [name, which] of [['linear', ', the smallest'], ['cubicOut', ''], ['bounceInOut', ', the largest']]) {
			feature(
				`\`${name}\` of \`svelte/easing\`${which}`,
				[`import { ${name} } from 'svelte/easing'; const f = () => console.log(${name}(count));`, TICK],
				[`const f = () => console.log(count);`, TICK]
			);
		}
	}),

	group('Special elements', undefined, {}, (feature) => {
		feature('`<svelte:window onkeydown>`', `<svelte:window onkeydown={() => count++} />`);
		feature('`<svelte:document onvisibilitychange>`', `<svelte:document onvisibilitychange={() => count++} />`);
		feature('`<svelte:body onmouseenter>`', `<svelte:body onmouseenter={() => count++} />`);
		feature('`<svelte:head>`', `<svelte:head><meta name="x" content="y" /></svelte:head>`, `<meta name="x" content="y" />`);
		feature('`<svelte:head>` with a `<title>` that changes', `<svelte:head><title>{count}</title></svelte:head>`, `<p>{count}</p>`);
		feature('`<svelte:element>`', `<svelte:element this={count ? 'p' : 'b'}>x</svelte:element>`, `<p>x</p>`);
		feature(
			'An attribute that changes, on top of `<svelte:element>`. It counts as a spread',
			`<svelte:element this={count ? 'p' : 'b'} title={count}>x</svelte:element>`,
			`<svelte:element this={count ? 'p' : 'b'}>x</svelte:element>`
		);
		feature(
			'`<svelte:boundary>` with `failed`',
			`<svelte:boundary><p>x</p>{#snippet failed(error, reset)}<button onclick={reset}>y</button>{/snippet}</svelte:boundary>`,
			`<p>x</p><button onclick={() => count++}>y</button>`
		);
		feature('`<svelte:boundary>` with `onerror`', `<svelte:boundary onerror={() => count++}><p>x</p></svelte:boundary>`, `<p>x</p>`);
	}),

	group('Functions of `svelte`', undefined, {}, (feature) => {
		const run = (name: string, w: string, o: string) => feature(name, [w, ''], [o, '']);
		const call = (name: string, w: string, o: string) => feature(name, [w, TICK], [o, TICK]);

		feature('`hydrate` in place of `mount`', { entry: HYDRATE });
		feature('`unmount`', { entry: UNMOUNT }, { entry: MOUNT });
		run('`onMount`', `import { onMount } from 'svelte'; onMount(() => { console.log(1); });`, `console.log(1);`);
		run('`onDestroy`', `import { onDestroy } from 'svelte'; onDestroy(() => { console.log(1); });`, `console.log(1);`);
		run('`onAnimationFrame`', `import { onAnimationFrame } from 'svelte'; onAnimationFrame(() => { console.log(1); });`, `requestAnimationFrame(() => { console.log(1); });`);
		call('`tick`', `import { tick } from 'svelte'; const f = () => tick();`, `const f = () => Promise.resolve();`);
		call('`settled`', `import { settled } from 'svelte'; const f = () => settled();`, `const f = () => Promise.resolve();`);
		call('`flushSync`', `import { flushSync } from 'svelte'; const f = () => { count++; flushSync(); };`, `const f = () => { count++; };`);
		run(
			'`untrack`, in an `$effect`',
			`import { untrack } from 'svelte'; $effect(() => { console.log(untrack(() => count)); });`,
			`$effect(() => { console.log(count); });`
		);
		run(
			'`getAbortSignal`, in an `$effect`',
			`import { getAbortSignal } from 'svelte'; $effect(() => { console.log(count, getAbortSignal()); });`,
			`$effect(() => { console.log(count); });`
		);
		run('`setContext`, `getContext`', `import { setContext, getContext } from 'svelte'; setContext('k', 1); console.log(getContext('k'));`, `console.log(1);`);
		run('`hasContext`', `import { hasContext } from 'svelte'; console.log(hasContext('k'));`, `console.log(1);`);
		run('`getAllContexts`', `import { getAllContexts } from 'svelte'; console.log(getAllContexts());`, `console.log(1);`);
		run('`createContext`', `import { createContext } from 'svelte'; const [get, set] = createContext(); set(1); console.log(get());`, `console.log(1);`);
		feature(
			'`createRawSnippet`, on top of `{@render}`',
			[`import { createRawSnippet } from 'svelte'; const s = createRawSnippet(() => ({ render: () => '<p>x</p>' }));`, `{@render s()}`],
			`{#snippet s()}<p>x</p>{/snippet}{@render s()}`
		);
	}),

	group('`svelte/store`', undefined, {}, (feature) => {
		const log = (w: string, o: string): [Part, Part] => [[w, ''], [o, '']];

		feature('`writable`', ...log(`import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log);`, `console.log(0);`));
		feature('`readable`', ...log(`import { readable } from 'svelte/store'; const s = readable(0); s.subscribe(console.log);`, `console.log(0);`));
		feature(
			'`derived`, on top of `writable`',
			...log(
				`import { writable, derived } from 'svelte/store'; const s = writable(0); derived(s, (n) => n * 2).subscribe(console.log);`,
				`import { writable } from 'svelte/store'; const s = writable(0); s.subscribe((n) => console.log(n * 2));`
			)
		);
		feature(
			'`readonly`, on top of `writable`',
			...log(
				`import { writable, readonly } from 'svelte/store'; const s = writable(0); readonly(s).subscribe(console.log);`,
				`import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log);`
			)
		);
		feature(
			'`get`, on top of `writable`',
			...log(
				`import { writable, get } from 'svelte/store'; const s = writable(0); s.subscribe(console.log); console.log(get(s));`,
				`import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log); console.log(s);`
			)
		);
		feature(
			'`$store`, on top of `writable`',
			[`import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log);`, `<button onclick={() => $s++}>{$s}</button>`],
			[`import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log);`, `<button onclick={() => s.update((n) => n + 1)}>{count}</button>`]
		);
		feature('`toStore`', ...log(`import { toStore } from 'svelte/store'; toStore(() => count).subscribe(console.log);`, `console.log(count);`));
		feature(
			'`fromStore`, on top of `writable`',
			[`import { writable, fromStore } from 'svelte/store'; const s = writable(0); s.subscribe(console.log); const f = fromStore(s);`, `<p>{f.current}</p>`],
			[`import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log);`, `<p>{count}</p>`]
		);
	}),

	group('`svelte/reactivity`, `svelte/reactivity/window` and `svelte/motion`', undefined, {}, (feature) => {
		const R = 'svelte/reactivity';

		feature(
			'`SvelteMap`',
			[`import { SvelteMap } from '${R}'; const m = new SvelteMap();`, `<button onclick={() => m.set(1, 2)}>{m.get(1)}</button>`],
			[`const m = new Map();`, `<button onclick={() => m.set(1, 2)}>{m.get(1)}</button>`]
		);
		feature(
			'`SvelteSet`',
			[`import { SvelteSet } from '${R}'; const m = new SvelteSet();`, `<button onclick={() => m.add(1)}>{m.has(1)}</button>`],
			[`const m = new Set();`, `<button onclick={() => m.add(1)}>{m.has(1)}</button>`]
		);
		feature(
			'`SvelteDate`',
			[`import { SvelteDate } from '${R}'; const d = new SvelteDate(5);`, `<button onclick={() => console.log(d.getTime())}>x</button>`],
			[`const d = new Date(5);`, `<button onclick={() => console.log(d.getTime())}>x</button>`]
		);
		feature(
			'`SvelteURL`',
			[`import { SvelteURL } from '${R}'; const u = new SvelteURL('http://a');`, `<button onclick={() => (u.hash = 'b')}>{u.href}</button>`],
			[`const u = new URL('http://a');`, `<button onclick={() => (u.hash = 'b')}>{u.href}</button>`]
		);
		feature(
			'`SvelteURLSearchParams`',
			[`import { SvelteURLSearchParams } from '${R}'; const u = new SvelteURLSearchParams();`, `<button onclick={() => u.set('a', 'b')}>{u.get('a')}</button>`],
			[`const u = new URLSearchParams();`, `<button onclick={() => u.set('a', 'b')}>{u.get('a')}</button>`]
		);
		feature(
			'`MediaQuery`',
			[`import { MediaQuery } from '${R}'; const m = new MediaQuery('print');`, `<p>{m.current}</p>`],
			[`const m = matchMedia('print');`, `<p>{m.matches}</p>`]
		);
		feature(
			'`createSubscriber`',
			[`import { createSubscriber } from '${R}'; const start = () => () => {}; const subscribe = createSubscriber(start); const o = { get now() { subscribe(); return 1; } };`, `<p>{o.now}</p>`],
			[`const start = () => () => {}; const o = { get now() { start(); return 1; } };`, `<p>{o.now}</p>`]
		);
		feature(
			'`innerWidth` of `svelte/reactivity/window`',
			[`import { innerWidth } from 'svelte/reactivity/window';`, `<p>{innerWidth.current}</p>`],
			[`const w = window;`, `<p>{w.innerWidth}</p>`]
		);
		feature(
			'All ten values of `svelte/reactivity/window`',
			[
				`import * as w from 'svelte/reactivity/window';`,
				`<p>{w.innerWidth.current}{w.innerHeight.current}{w.outerWidth.current}{w.outerHeight.current}{w.scrollX.current}{w.scrollY.current}{w.screenLeft.current}{w.screenTop.current}{w.online.current}{w.devicePixelRatio.current}</p>`
			],
			[
				`const w = window;`,
				`<p>{w.innerWidth}{w.innerHeight}{w.outerWidth}{w.outerHeight}{w.scrollX}{w.scrollY}{w.screenLeft}{w.screenTop}{w.navigator.onLine}{w.devicePixelRatio}</p>`
			]
		);

		for (const name of ['Spring', 'Tween']) {
			feature(
				`\`${name}\``,
				[`import { ${name} } from 'svelte/motion'; const t = new ${name}(0);`, `<button onclick={() => (t.target = 1)}>{t.current}</button>`],
				[`const t = { current: 0, target: 0 };`, `<button onclick={() => (t.target = 1)}>{t.current}</button>`]
			);
		}

		feature(
			'`prefersReducedMotion`',
			[`import { prefersReducedMotion } from 'svelte/motion';`, `<p>{prefersReducedMotion.current}</p>`],
			[`const m = matchMedia('(prefers-reduced-motion: reduce)');`, `<p>{m.matches}</p>`]
		);
	}),

	group('Attachments and `svelte/attachments`', undefined, {}, (feature) => {
		const act = `const act = (node) => {};`;

		feature(
			'`createAttachmentKey`, on top of a spread',
			[`import { createAttachmentKey } from 'svelte/attachments'; ${act} const o = { [createAttachmentKey()]: act };`, `<p {...o}>x</p>`],
			[`${act} const o = { onclick: act };`, `<p {...o}>x</p>`]
		);
		feature(
			'`{@attach}` on a component that spreads its props',
			{ script: `${CHILD} ${act}`, markup: `<Child {@attach act} /><button onclick={act}>act</button>`, files: child(`let props = $props();`, `<p {...props}>x</p>`) },
			{ script: `${CHILD} ${act}`, markup: `<Child /><button onclick={act}>act</button>`, files: child(`let props = $props();`, `<p {...props}>x</p>`) }
		);
		feature(
			'`fromAction`, on top of `{@attach}`',
			[`import { fromAction } from 'svelte/attachments'; ${act}`, `<p {@attach fromAction(act)}>x</p>`],
			[act, `<p {@attach act}>x</p>`]
		);
	}),

	group('Compiler options and custom elements', 'The pages with `customElement` start with `<svelte:options customElement="my-app" />`. They are imported instead of mounted.', {}, (feature) => {
		const element = { options: ELEMENT, entry: REGISTER };
		const tag = `<svelte:options customElement="my-app" />`;
		const page = (script: string, markup: string) => tag + runes_page(script, markup);

		feature('`discloseVersion`, which is on unless it is turned off', { options: { discloseVersion: true } });
		feature("`fragments: 'tree'`", { options: { fragments: 'tree' } });
		feature('`customElement`, in place of `mount`', { ...element, page });
		feature(
			'A prop, on top of `customElement`',
			{ ...element, page, script: `let { value } = $props();`, markup: `<p>{value}</p>` },
			{ ...element, page, markup: `<p>{count}</p>` }
		);
		feature('`<slot>`, on top of `customElement`', { ...element, page, markup: `<slot />` }, { ...element, page });
		feature(
			'`$$slots`, on top of `<slot>` in a custom element',
			{ ...element, page, markup: `<slot /><p>{$$slots.a}</p>` },
			{ ...element, page, markup: `<slot /><p>{count}</p>` }
		);
		feature(
			'`$host`, on top of `customElement`',
			{ ...element, page, markup: `<button onclick={() => $host().click()}>x</button>` },
			{ ...element, page, markup: `<button onclick={() => document.body.click()}>x</button>` }
		);
	}),

	group(
		'`experimental.async`',
		'The first row is what the option costs an app that does not use it any further. The others are on top of that.',
		{ options: ASYNC },
		(feature) => {
			const load = `const load = async (n) => n;`;
			const use = `<button onclick={load}>load</button>`;

			feature('The option itself', {}, { options: undefined });
			feature('`await` in a text or an attribute', [load, `<p>{await load(count)}</p>${use}`], [load, `<p>{count}</p>${use}`]);
			feature(
				'`await` in the expression of a block, on top of `{#if}`',
				[load, `{#if await load(count)}<p>x</p>{/if}${use}`],
				[load, `{#if count}<p>x</p>{/if}${use}`]
			);
			feature('`$derived(await ...)`', [`${load} let d = $derived(await load(count));`, `<p>{d}</p>${use}`], [load, `<p>{count}</p>${use}`]);
			feature('`await` at the top level of a component', [`${load} const d = await load(1);`, `<p>{d}</p>${use}`], [load, `<p>{count}</p>${use}`]);
			feature(
				'`<svelte:boundary>` with `pending`',
				`<svelte:boundary><p>x</p>{#snippet pending()}<b>y</b>{/snippet}</svelte:boundary>`,
				`<p>x</p><b>y</b>`
			);
			feature(
				'`fork`',
				[`import { fork } from 'svelte'; const f = () => fork(() => { count++; }).commit();`, TICK],
				[`const f = () => { count++; };`, TICK]
			);
			feature(
				'`hydratable`, on top of `await` and `hydrate`',
				{ entry: HYDRATE, script: `import { hydratable } from 'svelte'; ${load} const d = await hydratable('k', () => load(1));`, markup: `<p>{d}</p>` },
				{ entry: HYDRATE, script: `${load} const d = await load(1);`, markup: `<p>{d}</p>` }
			);
			feature(
				'`for await` at the top level of a component',
				[`async function* all() { yield 1; } for await (const n of all()) console.log(n);`, ''],
				[`async function* all() { yield 1; } all().next().then(console.log);`, '']
			);
		},
		true
	),

	group(
		'Legacy mode and deprecated syntax',
		'The first row is what legacy mode costs a page that does nothing else with it. The others are on top of that. Where a page has `on:click`, its first two buttons use that as well, because Svelte does not allow both kinds in one component.',
		{ options: LEGACY, page: legacy_page },
		(feature) => {
			const plain = { script: CHILD, markup: `<Child />`, files: child('', `<p>x</p>`) };
			const button = { script: CHILD, markup: `<Child />`, files: child('', `<button>x</button>`) };

			feature('Legacy mode itself', {}, { options: undefined, page: runes_page });
			feature('`$:`', [`let d; $: d = count * 2;`, `<p>{d}</p>`], `<p>{count * 2}</p>`);
			feature('`export let`', { script: CHILD, markup: `<Child value={count} />`, files: child(`export let value;`, `<p>{value}</p>`) }, TEXT_CHILD);
			feature(
				'`bind:value` on a component, on top of `export let`',
				{ script: CHILD, markup: `<Child bind:value={count} />`, files: child(`export let value;`, `<button onclick={() => value++}>{value}</button>`) },
				{ script: CHILD, markup: `<Child value={count} />`, files: child(`export let value;`, `<button onclick={() => value++}>{value}</button>`) }
			);
			feature('`$$props`', { script: CHILD, markup: `<Child value={count} />`, files: child('', `<p>{$$props.value}</p>`) }, TEXT_CHILD);
			feature('`$$restProps`', { script: CHILD, markup: `<Child value={count} />`, files: child('', `<p>{$$restProps.value}</p>`) }, TEXT_CHILD);
			feature(
				'`on:click`, in place of `onclick`',
				{ page: on_page, markup: `<button on:click={() => count++}>x</button>` },
				`<button onclick={() => count++}>x</button>`
			);
			feature(
				'`on:click\\|preventDefault`, on top of `on:click`',
				{ page: on_page, markup: `<button on:click|preventDefault={() => count++}>x</button>` },
				{ page: on_page, markup: `<button on:click={() => count++}>x</button>` }
			);
			feature(
				'`on:click` without a handler (forwarding), on top of `on:click`',
				{ ...button, page: on_page, files: child('', `<button on:click>x</button>`) },
				{ ...button, page: on_page }
			);
			feature(
				'`createEventDispatcher` and `on:done` on a component',
				{ script: CHILD, markup: `<Child on:done={() => count++} />`, files: child(`import { createEventDispatcher } from 'svelte'; const send = createEventDispatcher();`, `<button onclick={() => send('done')}>x</button>`) },
				{ script: CHILD, markup: `<Child />`, files: child('', `<button onclick={() => console.log('done')}>x</button>`) }
			);
			feature('`<slot>`', { script: CHILD, markup: `<Child><b>x</b></Child>`, files: child('', `<p><slot /></p>`) }, { ...plain, files: child('', `<p><b>x</b></p>`) });
			feature(
				'`<slot name="...">`',
				{ script: CHILD, markup: `<Child><b slot="a">x</b></Child>`, files: child('', `<p><slot name="a" /></p>`) },
				{ ...plain, files: child('', `<p><b>x</b></p>`) }
			);
			feature(
				'`<svelte:fragment slot="...">`, on top of `<slot name="...">`',
				{ script: CHILD, markup: `<Child><svelte:fragment slot="a"><b>x</b></svelte:fragment></Child>`, files: child('', `<p><slot name="a" /></p>`) },
				{ script: CHILD, markup: `<Child><b slot="a">x</b></Child>`, files: child('', `<p><slot name="a" /></p>`) }
			);
			feature(
				'`$$slots`, on top of `<slot>`',
				{ script: CHILD, markup: `<Child><b>x</b></Child>`, files: child('', `<p><slot />{$$slots.a}</p>`) },
				{ script: CHILD, markup: `<Child><b>x</b></Child>`, files: child('let n = Math.random();', `<p><slot />{n}</p>`) }
			);
			feature(
				'`let:`, on top of `<slot>`',
				{ script: CHILD, markup: `<Child let:n><b>{n}</b></Child>`, files: child('', `<p><slot n={1} /></p>`) },
				{ script: CHILD, markup: `<Child><b>{count}</b></Child>`, files: child('', `<p><slot /></p>`) }
			);
			feature('`<svelte:component>`', { ...plain, markup: `<svelte:component this={count ? Child : null} />` }, plain);
			feature(
				'`<svelte:self>`, on top of `{#if}`',
				{ script: CHILD, markup: `<Child />`, files: child(`let n = Math.random();`, `{#if n > 0.5}<svelte:self />{/if}`) },
				{ script: CHILD, markup: `<Child />`, files: child(`import Self from './Child.svelte'; let n = Math.random();`, `{#if n > 0.5}<Self />{/if}`) }
			);
			feature(
				'`accessors`, on top of `export let`',
				{ script: CHILD, markup: `<Child value={count} />`, files: { 'Child.svelte': `<svelte:options accessors /><script>export let value;</script><p>{value}</p>` } },
				{ script: CHILD, markup: `<Child value={count} />`, files: child(`export let value;`, `<p>{value}</p>`) }
			);
			feature('`beforeUpdate`', [`import { beforeUpdate } from 'svelte'; beforeUpdate(() => { console.log(1); });`, ''], [`console.log(1);`, '']);
			feature('`afterUpdate`', [`import { afterUpdate } from 'svelte'; afterUpdate(() => { console.log(1); });`, ''], [`console.log(1);`, '']);
		},
		true
	),

	group('`svelte/legacy` and other deprecated API', 'In runes mode, on the same page as everything before legacy mode. Where a row names several, the first one is measured.', {}, (feature) => {
		const L = 'svelte/legacy';

		feature('`createClassComponent`, in place of `mount`', {
			entry: `import { createClassComponent } from '${L}'; import App from './App.svelte'; createClassComponent({ component: App, target: document.body });`
		});
		feature('`asClassComponent`, in place of `mount`', {
			entry: `import { asClassComponent } from '${L}'; import App from './App.svelte'; const C = asClassComponent(App); new C({ target: document.body });`
		});
		feature('`run`', [`import { run } from '${L}'; run(() => { console.log(count); });`, ''], [`console.log(count);`, '']);
		feature(
			'`handlers`',
			[`import { handlers } from '${L}';`, `<p onclick={handlers(() => count++, () => count++)}>x</p>`],
			`<p onclick={() => { count++; count++; }}>x</p>`
		);
		feature('`createBubbler`', [`import { createBubbler } from '${L}'; const bubble = createBubbler();`, `<p onclick={bubble('click')}>x</p>`], `<p onclick={() => count++}>x</p>`);
		feature('`preventDefault`, `stopPropagation`, `stopImmediatePropagation`, `once`, `self`, `trusted`', [`import { preventDefault } from '${L}';`, `<p onclick={preventDefault(() => count++)}>x</p>`], `<p onclick={() => count++}>x</p>`);

		feature(
			'`passive`, `nonpassive`, on top of `use:`',
			[`import { passive } from '${L}'; const f = () => count++;`, `<p use:passive={['click', () => f]}>x</p>${TICK}`],
			[`const f = () => count++; const act = (node, options) => {};`, `<p use:act={['click', () => f]}>x</p>${TICK}`]
		);

		for (const name of ['spring', 'tweened']) {
			feature(
				`\`${name}\` of \`svelte/motion\``,
				[`import { ${name} } from 'svelte/motion'; const s = ${name}(0); s.subscribe(console.log);`, ''],
				[`console.log(0);`, '']
			);
		}

		feature('`compatibility.componentApi: 4`', { options: { compatibility: { componentApi: 4 } } });
	}, true)
];

/** Pages that show what the deltas do not: using something twice, and things that share code */
export const TOGETHER = {
	once: scenario('one `{#if}`', { markup: `{#if count}<p>x</p>{/if}<p>y</p>` }),
	twice: scenario('two `{#if}`', { markup: `{#if count}<p>x</p>{/if}{#if count > 1}<p>y</p>{/if}` }),
	/** The rows whose sum is compared with one page that has all of them */
	parts: ['`{#if}`', '`{#key}`', '`<svelte:element>`', '`{#await}` with `{:then}` and `{:catch}`'],
	all: scenario('all of them', {
		script: `const p = Promise.resolve(1);`,
		markup: `{#if count}<p>x</p>{/if}{#key count}<p>x</p>{/key}<svelte:element this={count ? 'p' : 'b'}>x</svelte:element>{#await p}<p>x</p>{:then v}<p>{v}</p>{:catch e}<p>{e}</p>{/await}`
	}),
	none: scenario('none of them', {
		script: `const p = Promise.resolve(1); p.then(console.log);`,
		markup: `<p>x</p><p>x</p><p>x</p><p>x</p><p>{count}</p><p>{count}</p>`
	})
};
