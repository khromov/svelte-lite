<!-- Written by `npm run size:features`. Change scripts/feature-size.ts or scripts/size/table.ts instead -->

# The features of Svelte, and how each one is measured

The worksheet of [FEATURE_SIZE_TABLE.md](FEATURE_SIZE_TABLE.md), which has the sizes: 231 features of
Svelte 5.63.0, each with the page that uses it and the page that it is compared with. The size of the
feature is the difference between the two.

What is shown goes into this page, scripts below `setup()` and markup at the end:

```svelte
<script>
	import { setup } from './setup.js';
	let count = $state(0);
	setup();
</script>
<button onclick={() => count++}>{count}</button>
<button onclick={() => (count = count * 2)}>double</button>
```

It is `App.svelte`, and mounted with `mount(App, { target: document.body })` unless a row shows
something else. Pages in legacy mode have `let count = 0` instead. "Nothing" means the page as it is.

**What it calls** is what the compiled page needs of Svelte's runtime that the other one does not:
functions of `svelte/internal/client` (`$`), and imports from `svelte`. If it is empty, the feature
is compiled to plain JavaScript or to functions that the other page calls too.

**svelte-lite** says whether the feature is in it. [README.md](README.md#what-is-supported) lists where one that is
behaves differently.

## Runes

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `$state` with an object or array | `let o = $state({ a: 1 });`<br>`<button onclick={() => o.a++}>{o.a}</button>` | `let o = { a: 1 };`<br>`<button onclick={() => o.a++}>{o.a}</button>` | `$.proxy` | ✅ |
| `$state` in a class field | `class C { n = $state(0) } const c = new C();`<br>`<button onclick={() => c.n++}>{c.n}</button>` | `class C { n = 0 } const c = new C();`<br>`<button onclick={() => c.n++}>{c.n}</button>` |  | ✅ |
| `$state.raw` | `let o = $state.raw({ a: 1 });`<br>`<button onclick={() => (o = { a: 2 })}>{o.a}</button>` | `let o = { a: 1 };`<br>`<button onclick={() => (o = { a: 2 })}>{o.a}</button>` |  | ✅ |
| `$state.deep(...)` as an expression | `const make = () => $state.deep({ a: 1 }); const o = make();`<br>`<button onclick={() => o.a++}>{o.a}</button>` | `const make = () => ({ a: 1 }); const o = make();`<br>`<button onclick={() => o.a++}>{o.a}</button>` | `$.proxy` | ✅ |
| `$state.snapshot` | `<button onclick={() => console.log($state.snapshot(count))}>log</button>` | `<button onclick={() => console.log(count)}>log</button>` | `$.snapshot` | ✅ |
| `$state.eager` in markup | `<p>{$state.eager(count)}</p>` | `<p>{count}</p>` | `$.eager` | ✅ |
| `$state.eager` in a function | `<button onclick={() => console.log($state.eager(count))}>log</button>` | `<button onclick={() => console.log(count)}>log</button>` | `$.eager` | ✅ |
| `$derived` | `let d = $derived(count * 2);`<br>`<p>{d}</p>` | `<p>{count * 2}</p>` | `$.derived` | ✅ |
| `$derived.by` | `let d = $derived.by(() => count * 2);`<br>`<p>{d}</p>` | `<p>{count * 2}</p>` | `$.derived` | ✅ |
| `$derived.deep` | `let d = $derived.deep({ n: count });`<br>`<p>{d.n}</p>` | `<p>{count}</p>` | `$.derived`, `$.proxy` | ✅ |
| `$effect` | `$effect(() => { console.log(count); });` | `console.log(count);` | `$.user_effect` | ✅ |
| `$effect.pre` | `$effect.pre(() => { console.log(count); });` | `console.log(count);` | `$.user_pre_effect` | ✅ |
| `$effect.root` | `const f = $effect.root(() => { console.log(count); });`<br>`<button onclick={f}>f</button>` | `const f = () => { console.log(count); };`<br>`<button onclick={f}>f</button>` | `$.effect_root` | ✅ |
| `$effect.tracking` | `console.log($effect.tracking());` | `console.log(count);` | `$.effect_tracking` | ✅ |
| `$effect.pending` | `<p>{$effect.pending()}</p>` | `<p>{count}</p>` | `$.eager`, `$.pending` | ✅ |
| `$inspect` | `$inspect(count);` | nothing |  | ✅ |
| `$inspect(...).with` | `$inspect(count).with(console.trace);` | nothing |  | ✅ |
| `$inspect.trace` | `$effect(() => { $inspect.trace(); console.log(count); });` | `$effect(() => { console.log(count); });` |  | ✅ |

## Components and props

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| A second component | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <p>x</p>` | `<p>x</p>` |  | ✅ |
| `$props` | `import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <script>let { value } = $props();</script><p>{value}</p>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>let value = Math.random();</script><p>{value}</p>` |  | ✅ |
| `$props` with a fallback that is a constant | `import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <script>let { value = 5 } = $props();</script><p>{value}</p>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>let value = Math.random();</script><p>{value}</p>` | `$.prop` | ✅ |
| `$props` with a fallback that is an object or a call | `import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <script>let { value = [] } = $props();</script><p>{value}</p>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>let value = Math.random();</script><p>{value}</p>` | `$.prop` | ✅ |
| `$props` with a rest element, `...rest` | `import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <script>let { ...rest } = $props();</script><button onclick={() => console.log(rest)}>x</button>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <button onclick={() => console.log(1)}>x</button>` | `$.rest_props` | ✅ |
| A function that a component exports | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>export function f() { console.log(1); }</script><button onclick={f}>x</button>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>function f() { console.log(1); }</script><button onclick={f}>x</button>` |  | ✅ |
| A prop that the component itself assigns to | `import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <script>let { value } = $props();</script><button onclick={() => value++}>{value}</button>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>let value = $state(0);</script><button onclick={() => value++}>{value}</button>` | `$.prop`, `$.update_prop` | ✅ |
| `$bindable` and `bind:value` on a component | `import Child from './Child.svelte';`<br>`<Child bind:value={count} />`<br>`Child.svelte: <script>let { value = $bindable() } = $props();</script><button onclick={() => value++}>{value}</button>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>let value = $state(0);</script><button onclick={() => value++}>{value}</button>` | `$.prop`, `$.update_prop` | ✅ |
| `$props.id` | `const id = $props.id();`<br>`<p>{id}</p>` | `<p>{count}</p>` | `$.props_id` | ✅ |
| `{...props}` on a component | `import Child from './Child.svelte'; let o = $state({ value: 1 });`<br>`<Child {...o} />`<br>`Child.svelte: <script>let { value } = $props();</script><p>{value}</p>` | `import Child from './Child.svelte'; let o = $state({ value: 1 });`<br>`<Child value={o.value} />`<br>`Child.svelte: <script>let { value } = $props();</script><p>{value}</p>` | `$.spread_props` | ✅ |
| A component that is state, `<C />` | `import Child from './Child.svelte'; let C = $state.raw(Child);`<br>`<C /><button onclick={() => (C = null)}>x</button>`<br>`Child.svelte: <p>x</p>` | `import Child from './Child.svelte'; let C = $state.raw(Child);`<br>`<Child /><button onclick={() => (C = null)}>x</button>`<br>`Child.svelte: <p>x</p>` | `$.component` | ✅ |
| `--css-prop` on a component | `import Child from './Child.svelte';`<br>`<Child --color="red" />`<br>`Child.svelte: <p>x</p>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <p>x</p>` | `$.css_props`, `$.reset` | ✅ |

## Blocks and tags

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `{#if}` | `{#if count}<p>x</p>{/if}` | `<p>x</p>` | `$.if` | ✅ |
| `{#if}` with `{:else if}` and `{:else}` | `{#if count > 2}<p>x</p>{:else if count}<p>y</p>{:else}<p>z</p>{/if}` | `<p>x</p><p>y</p><p>z</p>` | `$.if` | ✅ |
| `{#each}` | `let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul>{#each items as item}<li>{item.id}</li>{/each}</ul>` | `let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul><li>{items[0].id}</li></ul>` | `$.each`, `$.index` | ✅ |
| `{#each}` with an index | `let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul>{#each items as item, i}<li>{item.id}{i}</li>{/each}</ul>` | `let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul><li>{items[0].id}</li></ul>` | `$.each`, `$.index` | ✅ |
| `{#each}` with a key | `let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul>{#each items as item (item.id)}<li>{item.id}</li>{/each}</ul>` | `let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul><li>{items[0].id}</li></ul>` | `$.each` | ✅ |
| `{#each}` with `{:else}` | `let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul>{#each items as item}<li>{item.id}</li>{:else}<li>x</li>{/each}</ul>` | `let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul><li>{items[0].id}</li><li>x</li></ul>` | `$.each`, `$.index` | ✅ |
| `{#key}` | `{#key count}<p>x</p>{/key}` | `<p>x</p>` | `$.key` | ✅ |
| `{#await}` with `{:then}` and `{:catch}` | `const p = Promise.resolve(1);`<br>`{#await p}<p>x</p>{:then v}<p>{v}</p>{:catch e}<p>{e}</p>{/await}` | `const p = Promise.resolve(1); p.then(console.log);`<br>`<p>x</p><p>{count}</p><p>{count}</p>` | `$.await` | ✅ |
| `{#snippet}` and `{@render}` in the same component | `{#snippet s(n)}<p>{n}</p>{/snippet}{@render s(count)}` | `<p>{count}</p>` | `$.noop` | ✅ |
| `{@render children?.()}` in a component | `import Child from './Child.svelte';`<br>`<Child><b>x</b></Child>`<br>`Child.svelte: <script>let { children } = $props();</script><p>{@render children?.()}</p>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <p><b>x</b></p>` | `$.child`, `$.snippet`, `$.noop`, `$.reset` | ✅ |
| `{@html}` | `<div>{@html count}</div>` | `<div>{count}</div>` | `$.html`, `$.reset` | ✅ |
| `{const ...}` | `<div>{const n = count * 2}{n}</div>` | `<div>{count * 2}</div>` |  | ✅ |
| `{let ...}` with `$state` | `<div>{let n = $state(0)}<button onclick={() => n++}>{n}</button></div>` | `let n = $state(0);`<br>`<div><button onclick={() => n++}>{n}</button></div>` |  | ✅ |
| `{@const}` | `{#if count}{@const n = count * 2}<p>{n}</p>{/if}` | `{#if count}<p>{count * 2}</p>{/if}` | `$.derived` | ✅ |
| `{@debug}` | `{@debug count}` | nothing | `$.snapshot` | ✅ |

## Elements and attributes

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| A text that changes, `{count}` | `<p>{count}</p>` | `<p>x</p>` |  | ✅ |
| A text with a function call in it, `{f()}` | `const f = () => count;`<br>`<p>{f()}</p><button onclick={f}>f</button>` | `const f = () => count;`<br>`<p>{count}</p><button onclick={f}>f</button>` |  | ✅ |
| An attribute that changes, `title={...}` | `<p title={count}>x</p>` | `<p>x</p>` | `$.set_attribute` | ✅ |
| A property that changes, `disabled={...}` | `<button disabled={count > 1}>x</button>` | `<button>x</button>` |  | ✅ |
| `{...spread}` | `let o = $state.raw({ title: 'x' });`<br>`<button {...o} onclick={() => (o = { title: 'y' })}>{o.title}</button>` | `let o = $state.raw({ title: 'x' });`<br>`<button onclick={() => (o = { title: 'y' })}>{o.title}</button>` | `$.attribute_effect` | ✅ |
| A property or attribute of a custom element, `<my-tag title={...}>` | `<my-tag title={count}></my-tag>` | `<my-tag></my-tag>` | `$.set_custom_element_data` | ✅ |
| `class="a {...}"`, which is always a string | `<p class="a {count}">x</p>` | `<p>x</p>` | `$.set_class` | ✅ |
| `class={...}`, which can be an object or array | `<p class={{ a: count }}>x</p>` | `<p>x</p>` | `$.set_class`, `$.clsx` | ✅ |
| `class:` | `<p class:a={count}>x</p>` | `<p>x</p>` | `$.set_class` | ✅ |
| `style={...}` | `<p style={count ? 'color: red' : ''}>x</p>` | `<p>x</p>` | `$.set_style` | ✅ |
| `style:` | `<p style:color={count ? 'red' : ''}>x</p>` | `<p>x</p>` | `$.set_style` | ✅ |
| `value={...}` on an `<input>` | `<input value={count} />` | `<input />` | `$.remove_input_defaults`, `$.set_value` | ✅ |
| `checked={...}` on an `<input>` | `<input type="checkbox" checked={count > 1} />` | `<input type="checkbox" />` | `$.remove_input_defaults`, `$.set_checked` | ✅ |
| `value={...}` on a `<textarea>` | `<textarea value={count}></textarea>` | `<textarea></textarea>` | `$.remove_textarea_child`, `$.set_value` | ✅ |
| `value={...}` on a `<select>` | `<select value={count}><option value={1}>1</option></select>` | `<select><option value={1}>1</option></select>` | `$.init_select`, `$.select_option` | ✅ |
| `defaultValue={...}` on an `<input>` | `<input defaultValue={count} />` | `<input />` |  | ✅ |
| `defaultChecked={...}` on an `<input>` | `<input type="checkbox" defaultChecked={count > 1} />` | `<input type="checkbox" />` |  | ✅ |
| `defaultValue={...}` on a `<select>` | `<select defaultValue={count}><option value={1}>1</option></select>` | `<select><option value={1}>1</option></select>` | `$.init_select`, `$.set_default_select_value` | ✅ |
| `<button>` with `<selectedcontent>` in a `<select>` (customizable select) | `<select><button><selectedcontent></selectedcontent></button><option>1</option></select>` | `<select><option>1</option></select>` | `$.customizable_select`, `$.child`, `$.selectedcontent`, `$.reset` | ✅ |
| Elements in an `<option>` (customizable select) | `<select><option value={1}><b>{count}</b></option></select>` | `<select><option value={1}>{count}</option></select>` | `$.customizable_select` | ✅ |
| `autofocus` | `<input autofocus />` | `<input />` | `$.autofocus` | ✅ |
| SVG in the markup around it | `<svg><circle r="1" /></svg>` | `<div><p></p></div>` |  | ✅ |
| SVG in a block inside the `<svg>` | `<svg>{#if count}<circle r="1" />{/if}</svg>` | `<div>{#if count}<p></p>{/if}</div>` | `$.from_svg` | ✅ |
| MathML in a block inside the `<math>` | `<math>{#if count}<mi>x</mi>{/if}</math>` | `<div>{#if count}<p>x</p>{/if}</div>` | `$.from_mathml` | ✅ |
| `xlink:href={...}` | `<svg><use xlink:href={'#' + count} /></svg>` | `<svg><use /></svg>` | `$.set_xlink_attribute` | ✅ |
| `use:` | `const act = (node) => {};`<br>`<p use:act>x</p><button onclick={act}>act</button>` | `const act = (node) => {};`<br>`<p>x</p><button onclick={act}>act</button>` | `$.action` | ✅ |
| `use:` with a parameter | `const act = (node, n) => {};`<br>`<p use:act={count}>x</p><button onclick={act}>act</button>` | `const act = (node, n) => {};`<br>`<p>x</p><button onclick={act}>act</button>` | `$.action` | ✅ |
| `{@attach}` | `const act = (node) => {};`<br>`<p {@attach act}>x</p><button onclick={act}>act</button>` | `const act = (node) => {};`<br>`<p>x</p><button onclick={act}>act</button>` | `$.attach` | ✅ |
| Scoped CSS in a file of its own. Only its class names in the JavaScript count here | `<p>x</p><style>p { color: red }</style>` | `<p>x</p>` |  | ✅ |
| Scoped CSS in the bundle, `css: 'injected'` | `compiler options: {"css":"injected"}`<br>`<p>x</p><style>p { color: red }</style>` | `<p>x</p>` | `$.append_styles` | ✅ |

## Events

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| Another `onclick={...}` | `<p onclick={() => count++}>x</p>` | `<p>x</p>` |  | ✅ |
| An event that Svelte does not delegate, `onscroll={...}` | `<p onscroll={() => count++}>x</p>` | `<p>x</p>` | `$.event` | ✅ |
| The capture phase, `onclickcapture={...}` | `<p onclickcapture={() => count++}>x</p>` | `<p>x</p>` | `$.event` | ✅ |
| `on` of `svelte/events` | `import { on } from 'svelte/events'; on(document, 'click', () => count++);` | `document.addEventListener('click', () => count++);` | `on` | ✅ |

## Bindings

Where a row names several, the first one is measured. The others differ from it by about the length of their names. The rows with a proxy do not need it if the variable is `$state.raw` instead of `$state`, which makes them about 1,000 B smaller with svelte-lite (gzip). Two rows show that.

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `bind:value` on an `<input>` | `let v = $state('');`<br>`<input bind:value={v} />` | `<input />` | `$.remove_input_defaults`, `$.bind_value` | ✅ |
| `bind:value` on a number `<input>` | `let v = $state(0);`<br>`<input type="number" bind:value={v} />` | `<input type="number" />` | `$.remove_input_defaults`, `$.bind_value` | ✅ |
| `bind:value` on a `<textarea>` | `let v = $state('');`<br>`<textarea bind:value={v}></textarea>` | `<textarea></textarea>` | `$.remove_textarea_child`, `$.bind_value` | ✅ |
| `bind:value` on a `<select>` | `let v = $state('a');`<br>`<select bind:value={v}><option>a</option></select>` | `<select><option>a</option></select>` | `$.init_select`, `$.bind_select_value`, `$.proxy_selection` | ✅ |
| `bind:value` on a `<select multiple>` | `let v = $state(['a']);`<br>`<select multiple bind:value={v}><option>a</option></select>` | `<select multiple><option>a</option></select>` | `$.proxy`, `$.init_select`, `$.bind_select_value`, `$.proxy_selection` | ✅ |
| A function binding, on top of `bind:value` | `let v = $state('');`<br>`<input bind:value={() => v, (x) => (v = x.trim())} />` | `let v = $state('');`<br>`<input bind:value={v} />` |  | ✅ |
| `bind:checked` | `let v = $state(false);`<br>`<input type="checkbox" bind:checked={v} />` | `<input type="checkbox" />` | `$.remove_input_defaults`, `$.bind_checked` | ✅ |
| `bind:indeterminate` | `let v = $state(false);`<br>`<input type="checkbox" bind:indeterminate={v} />` | `<input type="checkbox" />` | `$.bind_property` | ✅ |
| `bind:group` with checkboxes | `let v = $state(['a']);`<br>`<input type="checkbox" value="a" bind:group={v} />` | `<input type="checkbox" value="a" />` | `$.proxy`, `$.remove_input_defaults`, `$.bind_group`, `$.proxy_selection` | ✅ |
| `bind:group` with radio buttons | `let v = $state('a');`<br>`<input type="radio" value="a" bind:group={v} />` | `<input type="radio" value="a" />` | `$.remove_input_defaults`, `$.bind_group`, `$.proxy_selection` | ✅ |
| `bind:files` | `let v = $state();`<br>`<input type="file" bind:files={v} />` | `<input type="file" />` | `$.bind_files` | ✅ |
| `bind:open` on `<details>` | `let v = $state(false);`<br>`<details bind:open={v}></details>` | `<details></details>` | `$.bind_property` | ✅ |
| `bind:this` on an element | `let v = $state();`<br>`<p bind:this={v}>x</p>` | `<p>x</p>` | `$.bind_this` | ✅ |
| `bind:this` on a component | `import Child from './Child.svelte'; let v = $state();`<br>`<Child bind:this={v} />`<br>`Child.svelte: <p>x</p>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <p>x</p>` | `$.bind_this` | ✅ |
| `bind:this` on a component, with `$state.raw` | `import Child from './Child.svelte'; let v = $state.raw();`<br>`<Child bind:this={v} />`<br>`Child.svelte: <p>x</p>` | `import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <p>x</p>` | `$.bind_this` | ✅ |
| `bind:focused` on an element | `let v = $state(false);`<br>`<input bind:focused={v} />` | `<input />` | `$.bind_focused` | ✅ |
| `bind:innerHTML`, `bind:innerText`, `bind:textContent` | `let v = $state('');`<br>`<p contenteditable bind:innerHTML={v}></p>` | `<p contenteditable></p>` | `$.bind_content_editable` | ✅ |
| `bind:clientWidth`, `bind:clientHeight`, `bind:offsetWidth`, `bind:offsetHeight` | `let v = $state(0);`<br>`<p bind:clientWidth={v}>x</p>` | `<p>x</p>` | `$.bind_element_size` | ✅ |
| `bind:contentRect`, `bind:contentBoxSize`, `bind:borderBoxSize`, `bind:devicePixelContentBoxSize` | `let v = $state();`<br>`<p bind:contentRect={v}>x</p>` | `<p>x</p>` | `$.bind_resize_observer` | ✅ |
| `bind:naturalWidth`, `bind:naturalHeight` on `<img>` | `let v = $state(0);`<br>`<img alt="" bind:naturalWidth={v} />` | `<img alt="" />` | `$.bind_property` | ✅ |
| `bind:currentTime` on `<video>` | `let v = $state(0);`<br>`<video bind:currentTime={v}></video>` | `<video></video>` | `$.bind_current_time` | ✅ |
| `bind:paused` on `<video>` | `let v = $state(true);`<br>`<video bind:paused={v}></video>` | `<video></video>` | `$.bind_paused` | ✅ |
| `bind:volume` on `<video>` | `let v = $state(1);`<br>`<video bind:volume={v}></video>` | `<video></video>` | `$.bind_volume` | ✅ |
| `bind:muted` on `<video>` | `let v = $state(false);`<br>`<video bind:muted={v}></video>` | `<video></video>` | `$.bind_muted` | ✅ |
| `bind:playbackRate` on `<video>` | `let v = $state(1);`<br>`<video bind:playbackRate={v}></video>` | `<video></video>` | `$.bind_playback_rate` | ✅ |
| `bind:buffered` on `<video>` | `let v = $state();`<br>`<video bind:buffered={v}></video>` | `<video></video>` | `$.bind_buffered` | ✅ |
| `bind:played` on `<video>` | `let v = $state();`<br>`<video bind:played={v}></video>` | `<video></video>` | `$.bind_played` | ✅ |
| `bind:seekable` on `<video>` | `let v = $state();`<br>`<video bind:seekable={v}></video>` | `<video></video>` | `$.bind_seekable` | ✅ |
| `bind:seeking` on `<video>` | `let v = $state(false);`<br>`<video bind:seeking={v}></video>` | `<video></video>` | `$.bind_seeking` | ✅ |
| `bind:ended` on `<video>` | `let v = $state(false);`<br>`<video bind:ended={v}></video>` | `<video></video>` | `$.bind_ended` | ✅ |
| `bind:readyState` on `<video>` | `let v = $state(0);`<br>`<video bind:readyState={v}></video>` | `<video></video>` | `$.bind_ready_state` | ✅ |
| `bind:duration` on `<video>` | `let v = $state(0);`<br>`<video bind:duration={v}></video>` | `<video></video>` | `$.bind_property` | ✅ |
| `bind:videoWidth`, `bind:videoHeight` on `<video>` | `let v = $state(0);`<br>`<video bind:videoWidth={v}></video>` | `<video></video>` | `$.bind_property` | ✅ |
| `<svelte:window bind:innerWidth>`, `bind:innerHeight`, `bind:outerWidth`, `bind:outerHeight` | `let v = $state(0);`<br>`<svelte:window bind:innerWidth={v} />` | nothing | `$.bind_window_size` | ✅ |
| `<svelte:window bind:innerWidth>`, with `$state.raw` | `let v = $state.raw(0);`<br>`<svelte:window bind:innerWidth={v} />` | nothing | `$.bind_window_size` | ✅ |
| `<svelte:window bind:scrollY>`, `bind:scrollX` | `let v = $state(0);`<br>`<svelte:window bind:scrollY={v} />` | nothing | `$.bind_window_scroll` | ✅ |
| `<svelte:window bind:online>` | `let v = $state(true);`<br>`<svelte:window bind:online={v} />` | nothing | `$.bind_online` | ✅ |
| `<svelte:window bind:devicePixelRatio>` | `let v = $state(1);`<br>`<svelte:window bind:devicePixelRatio={v} />` | nothing | `$.bind_property`, `$.window` | ✅ |
| `<svelte:window bind:focused>` | `let v = $state(false);`<br>`<svelte:window bind:focused={v} />` | nothing | `$.bind_window_focused` | ✅ |
| `<svelte:document bind:focused>` | `let v = $state(false);`<br>`<svelte:document bind:focused={v} />` | nothing | `$.bind_document_focused` | ✅ |
| `<svelte:body bind:focused>` | `let v = $state(false);`<br>`<svelte:body bind:focused={v} />` | nothing | `$.bind_body_focused` | ✅ |
| `<svelte:document bind:activeElement>` | `let v = $state();`<br>`<svelte:document bind:activeElement={v} />` | nothing | `$.bind_active_element` | ✅ |
| `<svelte:document bind:visibilityState>`, `bind:fullscreenElement`, `bind:pointerLockElement` | `let v = $state();`<br>`<svelte:document bind:visibilityState={v} />` | nothing | `$.bind_property`, `$.document` | ✅ |

## Transitions and animations

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `transition:` with a function of your own, on top of `{#if}` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:own>x</p>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p >x</p>{/if}<button onclick={own}>own</button>` | `$.transition` | ✅ |
| `in:` alone, on top of `{#if}` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p in:own>x</p>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p >x</p>{/if}<button onclick={own}>own</button>` | `$.transition` | ✅ |
| `out:` alone, on top of `{#if}` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p out:own>x</p>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p >x</p>{/if}<button onclick={own}>own</button>` | `$.transition` | ✅ |
| `transition:own\|global`, on top of `{#if}` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:own\|global>x</p>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p >x</p>{/if}<button onclick={own}>own</button>` | `$.transition` | ✅ |
| `animate:` with a function of your own, on top of `{#each}` with a key | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t }); let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul>{#each items as item (item.id)}<li animate:own>{item.id}</li>{/each}</ul><button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t }); let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul>{#each items as item (item.id)}<li >{item.id}</li>{/each}</ul><button onclick={own}>own</button>` | `$.animation` | ✅ |
| `fade` of `svelte/transition`, on top of `transition:` | `import { fade } from 'svelte/transition'; const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:fade>x</p>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:own>x</p>{/if}<button onclick={own}>own</button>` | `fade` | ✅ |
| `fly` of `svelte/transition`, on top of `transition:` | `import { fly } from 'svelte/transition'; const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:fly>x</p>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:own>x</p>{/if}<button onclick={own}>own</button>` | `fly` | ✅ |
| `slide` of `svelte/transition`, on top of `transition:` | `import { slide } from 'svelte/transition'; const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:slide>x</p>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:own>x</p>{/if}<button onclick={own}>own</button>` | `slide` | ✅ |
| `scale` of `svelte/transition`, on top of `transition:` | `import { scale } from 'svelte/transition'; const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:scale>x</p>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:own>x</p>{/if}<button onclick={own}>own</button>` | `scale` | ✅ |
| `blur` of `svelte/transition`, on top of `transition:` | `import { blur } from 'svelte/transition'; const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:blur>x</p>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p transition:own>x</p>{/if}<button onclick={own}>own</button>` | `blur` | ✅ |
| `draw` of `svelte/transition`, on top of `transition:` | `import { draw } from 'svelte/transition'; const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<svg><path transition:draw d="M0 0" /></svg>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<svg><path transition:own d="M0 0" /></svg>{/if}<button onclick={own}>own</button>` | `draw` | ✅ |
| `crossfade` of `svelte/transition`, on top of `in:` and `out:` | `import { crossfade } from 'svelte/transition'; const [send, receive] = crossfade({}); const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p in:send={{ key: 1 }} out:receive={{ key: 1 }}>x</p>{/if}<button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t });`<br>`{#if count}<p in:own={{ key: 1 }} out:own={{ key: 1 }}>x</p>{/if}<button onclick={own}>own</button>` | `crossfade` | ✅ |
| `flip` of `svelte/animate`, on top of `animate:` | `import { flip } from 'svelte/animate'; const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t }); let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul>{#each items as item (item.id)}<li animate:flip>{item.id}</li>{/each}</ul><button onclick={own}>own</button>` | `const own = () => ({ duration: 100, css: (t) => 'opacity: ' + t }); let items = $state([{ id: 1 }, { id: 2 }]);`<br>`<ul>{#each items as item (item.id)}<li animate:own>{item.id}</li>{/each}</ul><button onclick={own}>own</button>` | `flip` | ✅ |
| `linear` of `svelte/easing`, the smallest | `import { linear } from 'svelte/easing'; const f = () => console.log(linear(count));`<br>`<button onclick={f}>f</button>` | `const f = () => console.log(count);`<br>`<button onclick={f}>f</button>` | `linear` | ✅ |
| `cubicOut` of `svelte/easing` | `import { cubicOut } from 'svelte/easing'; const f = () => console.log(cubicOut(count));`<br>`<button onclick={f}>f</button>` | `const f = () => console.log(count);`<br>`<button onclick={f}>f</button>` | `cubicOut` | ✅ |
| `bounceInOut` of `svelte/easing`, the largest | `import { bounceInOut } from 'svelte/easing'; const f = () => console.log(bounceInOut(count));`<br>`<button onclick={f}>f</button>` | `const f = () => console.log(count);`<br>`<button onclick={f}>f</button>` | `bounceInOut` | ✅ |

## Special elements

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `<svelte:window onkeydown>` | `<svelte:window onkeydown={() => count++} />` | nothing | `$.event`, `$.window` | ✅ |
| `<svelte:document onvisibilitychange>` | `<svelte:document onvisibilitychange={() => count++} />` | nothing | `$.event`, `$.document` | ✅ |
| `<svelte:body onmouseenter>` | `<svelte:body onmouseenter={() => count++} />` | nothing | `$.event`, `$.document` | ✅ |
| `<svelte:head>` | `<svelte:head><meta name="x" content="y" /></svelte:head>` | `<meta name="x" content="y" />` | `$.head` | ✅ |
| `<svelte:head>` with a `<title>` that changes | `<svelte:head><title>{count}</title></svelte:head>` | `<p>{count}</p>` | `$.head`, `$.deferred_template_effect`, `$.document` | ✅ |
| `<svelte:element>` | `<svelte:element this={count ? 'p' : 'b'}>x</svelte:element>` | `<p>x</p>` | `$.element`, `$.text` | ✅ |
| An attribute that changes, on top of `<svelte:element>`. It counts as a spread | `<svelte:element this={count ? 'p' : 'b'} title={count}>x</svelte:element>` | `<svelte:element this={count ? 'p' : 'b'}>x</svelte:element>` | `$.attribute_effect` | ✅ |
| `<svelte:boundary>` with `failed` | `<svelte:boundary><p>x</p>{#snippet failed(error, reset)}<button onclick={reset}>y</button>{/snippet}</svelte:boundary>` | `<p>x</p><button onclick={() => count++}>y</button>` | `$.noop`, `$.boundary` | ✅ |
| `<svelte:boundary>` with `onerror` | `<svelte:boundary onerror={() => count++}><p>x</p></svelte:boundary>` | `<p>x</p>` | `$.boundary` | ✅ |

## Functions of `svelte`

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `hydrate` in place of `mount` | `import { hydrate } from 'svelte'; import App from './App.svelte'; hydrate(App, { target: document.body });` | nothing | `hydrate` | ✅ |
| `unmount` | `import { mount, unmount } from 'svelte'; import App from './App.svelte'; const app = mount(App, { target: document.body }); document.onclick = () => unmount(app);` | `import { mount } from 'svelte'; import App from './App.svelte'; const app = mount(App, { target: document.body }); document.onclick = () => console.log(app);` | `unmount` | ✅ |
| `onMount` | `import { onMount } from 'svelte'; onMount(() => { console.log(1); });` | `console.log(1);` | `onMount` | ✅ |
| `onDestroy` | `import { onDestroy } from 'svelte'; onDestroy(() => { console.log(1); });` | `console.log(1);` | `onDestroy` | ✅ |
| `onAnimationFrame` | `import { onAnimationFrame } from 'svelte'; onAnimationFrame(() => { console.log(1); });` | `requestAnimationFrame(() => { console.log(1); });` | `onAnimationFrame` | ✅ |
| `tick` | `import { tick } from 'svelte'; const f = () => tick();`<br>`<button onclick={f}>f</button>` | `const f = () => Promise.resolve();`<br>`<button onclick={f}>f</button>` | `tick` | ✅ |
| `settled` | `import { settled } from 'svelte'; const f = () => settled();`<br>`<button onclick={f}>f</button>` | `const f = () => Promise.resolve();`<br>`<button onclick={f}>f</button>` | `settled` | ✅ |
| `flushSync` | `import { flushSync } from 'svelte'; const f = () => { count++; flushSync(); };`<br>`<button onclick={f}>f</button>` | `const f = () => { count++; };`<br>`<button onclick={f}>f</button>` | `flushSync` | ✅ |
| `untrack`, in an `$effect` | `import { untrack } from 'svelte'; $effect(() => { console.log(untrack(() => count)); });` | `$effect(() => { console.log(count); });` | `untrack` | ✅ |
| `getAbortSignal`, in an `$effect` | `import { getAbortSignal } from 'svelte'; $effect(() => { console.log(count, getAbortSignal()); });` | `$effect(() => { console.log(count); });` | `getAbortSignal` | ✅ |
| `setContext`, `getContext` | `import { setContext, getContext } from 'svelte'; setContext('k', 1); console.log(getContext('k'));` | `console.log(1);` | `setContext`, `getContext` | ✅ |
| `hasContext` | `import { hasContext } from 'svelte'; console.log(hasContext('k'));` | `console.log(1);` | `hasContext` | ✅ |
| `getAllContexts` | `import { getAllContexts } from 'svelte'; console.log(getAllContexts());` | `console.log(1);` | `getAllContexts` | ✅ |
| `createContext` | `import { createContext } from 'svelte'; const [get, set] = createContext(); set(1); console.log(get());` | `console.log(1);` | `createContext` | ✅ |
| `createRawSnippet`, on top of `{@render}` | `import { createRawSnippet } from 'svelte'; const s = createRawSnippet(() => ({ render: () => '<p>x</p>' }));`<br>`{@render s()}` | `{#snippet s()}<p>x</p>{/snippet}{@render s()}` | `createRawSnippet` | ✅ |

## `svelte/store`

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `writable` | `import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log);` | `console.log(0);` | `writable` | ✅ |
| `readable` | `import { readable } from 'svelte/store'; const s = readable(0); s.subscribe(console.log);` | `console.log(0);` | `readable` | ✅ |
| `derived`, on top of `writable` | `import { writable, derived } from 'svelte/store'; const s = writable(0); derived(s, (n) => n * 2).subscribe(console.log);` | `import { writable } from 'svelte/store'; const s = writable(0); s.subscribe((n) => console.log(n * 2));` | `derived` | ✅ |
| `readonly`, on top of `writable` | `import { writable, readonly } from 'svelte/store'; const s = writable(0); readonly(s).subscribe(console.log);` | `import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log);` | `readonly` | ✅ |
| `get`, on top of `writable` | `import { writable, get } from 'svelte/store'; const s = writable(0); s.subscribe(console.log); console.log(get(s));` | `import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log); console.log(s);` | `get` | ✅ |
| `$store`, on top of `writable` | `import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log);`<br>`<button onclick={() => $s++}>{$s}</button>` | `import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log);`<br>`<button onclick={() => s.update((n) => n + 1)}>{count}</button>` | `$.store_get`, `$.setup_stores`, `$.update_store` | ✅ |
| `toStore` | `import { toStore } from 'svelte/store'; toStore(() => count).subscribe(console.log);` | `console.log(count);` | `toStore` | ✅ |
| `fromStore`, on top of `writable` | `import { writable, fromStore } from 'svelte/store'; const s = writable(0); s.subscribe(console.log); const f = fromStore(s);`<br>`<p>{f.current}</p>` | `import { writable } from 'svelte/store'; const s = writable(0); s.subscribe(console.log);`<br>`<p>{count}</p>` | `fromStore` | ✅ |

## `svelte/reactivity`, `svelte/reactivity/window` and `svelte/motion`

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `SvelteMap` | `import { SvelteMap } from 'svelte/reactivity'; const m = new SvelteMap();`<br>`<button onclick={() => m.set(1, 2)}>{m.get(1)}</button>` | `const m = new Map();`<br>`<button onclick={() => m.set(1, 2)}>{m.get(1)}</button>` | `SvelteMap` | ✅ |
| `SvelteSet` | `import { SvelteSet } from 'svelte/reactivity'; const m = new SvelteSet();`<br>`<button onclick={() => m.add(1)}>{m.has(1)}</button>` | `const m = new Set();`<br>`<button onclick={() => m.add(1)}>{m.has(1)}</button>` | `SvelteSet` | ✅ |
| `SvelteDate` | `import { SvelteDate } from 'svelte/reactivity'; const d = new SvelteDate(5);`<br>`<button onclick={() => console.log(d.getTime())}>x</button>` | `const d = new Date(5);`<br>`<button onclick={() => console.log(d.getTime())}>x</button>` | `SvelteDate` | ✅ |
| `SvelteURL` | `import { SvelteURL } from 'svelte/reactivity'; const u = new SvelteURL('http://a');`<br>`<button onclick={() => (u.hash = 'b')}>{u.href}</button>` | `const u = new URL('http://a');`<br>`<button onclick={() => (u.hash = 'b')}>{u.href}</button>` | `SvelteURL` | ✅ |
| `SvelteURLSearchParams` | `import { SvelteURLSearchParams } from 'svelte/reactivity'; const u = new SvelteURLSearchParams();`<br>`<button onclick={() => u.set('a', 'b')}>{u.get('a')}</button>` | `const u = new URLSearchParams();`<br>`<button onclick={() => u.set('a', 'b')}>{u.get('a')}</button>` | `SvelteURLSearchParams` | ✅ |
| `MediaQuery` | `import { MediaQuery } from 'svelte/reactivity'; const m = new MediaQuery('print');`<br>`<p>{m.current}</p>` | `const m = matchMedia('print');`<br>`<p>{m.matches}</p>` | `MediaQuery` | ✅ |
| `createSubscriber` | `import { createSubscriber } from 'svelte/reactivity'; const start = () => () => {}; const subscribe = createSubscriber(start); const o = { get now() { subscribe(); return 1; } };`<br>`<p>{o.now}</p>` | `const start = () => () => {}; const o = { get now() { start(); return 1; } };`<br>`<p>{o.now}</p>` | `createSubscriber` | ✅ |
| `innerWidth` of `svelte/reactivity/window` | `import { innerWidth } from 'svelte/reactivity/window';`<br>`<p>{innerWidth.current}</p>` | `const w = window;`<br>`<p>{w.innerWidth}</p>` | `innerWidth` | ✅ |
| All ten values of `svelte/reactivity/window` | `import * as w from 'svelte/reactivity/window';`<br>`<p>{w.innerWidth.current}{w.innerHeight.current}{w.outerWidth.current}{w.outerHeight.current}{w.scrollX.current}{w.scrollY.current}{w.screenLeft.current}{w.screenTop.current}{w.online.current}{w.devicePixelRatio.current}</p>` | `const w = window;`<br>`<p>{w.innerWidth}{w.innerHeight}{w.outerWidth}{w.outerHeight}{w.scrollX}{w.scrollY}{w.screenLeft}{w.screenTop}{w.navigator.onLine}{w.devicePixelRatio}</p>` | `svelte/reactivity/window` | ✅ |
| `Spring` | `import { Spring } from 'svelte/motion'; const t = new Spring(0);`<br>`<button onclick={() => (t.target = 1)}>{t.current}</button>` | `const t = { current: 0, target: 0 };`<br>`<button onclick={() => (t.target = 1)}>{t.current}</button>` | `Spring` | ✅ |
| `Tween` | `import { Tween } from 'svelte/motion'; const t = new Tween(0);`<br>`<button onclick={() => (t.target = 1)}>{t.current}</button>` | `const t = { current: 0, target: 0 };`<br>`<button onclick={() => (t.target = 1)}>{t.current}</button>` | `Tween` | ✅ |
| `prefersReducedMotion` | `import { prefersReducedMotion } from 'svelte/motion';`<br>`<p>{prefersReducedMotion.current}</p>` | `const m = matchMedia('(prefers-reduced-motion: reduce)');`<br>`<p>{m.matches}</p>` | `prefersReducedMotion` | ✅ |

## Attachments and `svelte/attachments`

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `createAttachmentKey`, on top of a spread | `import { createAttachmentKey } from 'svelte/attachments'; const act = (node) => {}; const o = { [createAttachmentKey()]: act };`<br>`<p {...o}>x</p>` | `const act = (node) => {}; const o = { onclick: act };`<br>`<p {...o}>x</p>` | `createAttachmentKey` | ✅ |
| `{@attach}` on a component that spreads its props | `import Child from './Child.svelte'; const act = (node) => {};`<br>`<Child {@attach act} /><button onclick={act}>act</button>`<br>`Child.svelte: <script>let props = $props();</script><p {...props}>x</p>` | `import Child from './Child.svelte'; const act = (node) => {};`<br>`<Child /><button onclick={act}>act</button>`<br>`Child.svelte: <script>let props = $props();</script><p {...props}>x</p>` | `$.attachment` | ✅ |
| `fromAction`, on top of `{@attach}` | `import { fromAction } from 'svelte/attachments'; const act = (node) => {};`<br>`<p {@attach fromAction(act)}>x</p>` | `const act = (node) => {};`<br>`<p {@attach act}>x</p>` | `fromAction` | ✅ |

## Compiler options and custom elements

The pages with `customElement` start with `<svelte:options customElement="my-app" />`. They are imported instead of mounted.

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `discloseVersion`, which is on unless it is turned off | `compiler options: {"discloseVersion":true}` | nothing | `svelte/internal/disclose-version` | ✅ |
| `fragments: 'tree'` | `compiler options: {"fragments":"tree"}` | nothing | `$.from_tree` | ✅ |
| `customElement`, in place of `mount` | `compiler options: {"customElement":true}`<br>`import './App.svelte';` | nothing | `$.create_custom_element` | ✅ |
| A prop, on top of `customElement` | `compiler options: {"customElement":true}`<br>`import './App.svelte';`<br>`let { value } = $props();`<br>`<p>{value}</p>` | `compiler options: {"customElement":true}`<br>`import './App.svelte';`<br>`<p>{count}</p>` | `$.prop`, `$.flush` | ✅ |
| `<slot>`, on top of `customElement` | `compiler options: {"customElement":true}`<br>`import './App.svelte';`<br>`<slot />` | `compiler options: {"customElement":true}`<br>`import './App.svelte';` | `$.slot` | ✅ |
| `$$slots`, on top of `<slot>` in a custom element | `compiler options: {"customElement":true}`<br>`import './App.svelte';`<br>`<slot /><p>{$$slots.a}</p>` | `compiler options: {"customElement":true}`<br>`import './App.svelte';`<br>`<slot /><p>{count}</p>` | `$.sanitize_slots` | ✅ |
| `$host`, on top of `customElement` | `compiler options: {"customElement":true}`<br>`import './App.svelte';`<br>`<button onclick={() => $host().click()}>x</button>` | `compiler options: {"customElement":true}`<br>`import './App.svelte';`<br>`<button onclick={() => document.body.click()}>x</button>` |  | ✅ |

## `experimental.async`

The first row is what the option costs an app that does not use it any further. The others are on top of that.

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| The option itself | `compiler options: {"experimental":{"async":true}}` | nothing | `svelte/internal/flags/async` | ❌ |
| `await` in a text or an attribute | `compiler options: {"experimental":{"async":true}}`<br>`const load = async (n) => n;`<br>`<p>{await load(count)}</p><button onclick={load}>load</button>` | `compiler options: {"experimental":{"async":true}}`<br>`const load = async (n) => n;`<br>`<p>{count}</p><button onclick={load}>load</button>` |  | ❌ |
| `await` in the expression of a block, on top of `{#if}` | `compiler options: {"experimental":{"async":true}}`<br>`const load = async (n) => n;`<br>`{#if await load(count)}<p>x</p>{/if}<button onclick={load}>load</button>` | `compiler options: {"experimental":{"async":true}}`<br>`const load = async (n) => n;`<br>`{#if count}<p>x</p>{/if}<button onclick={load}>load</button>` | `$.async` | ❌ |
| `$derived(await ...)` | `compiler options: {"experimental":{"async":true}}`<br>`const load = async (n) => n; let d = $derived(await load(count));`<br>`<p>{d}</p><button onclick={load}>load</button>` | `compiler options: {"experimental":{"async":true}}`<br>`const load = async (n) => n;`<br>`<p>{count}</p><button onclick={load}>load</button>` | `$.run`, `$.async_derived` | ❌ |
| `await` at the top level of a component | `compiler options: {"experimental":{"async":true}}`<br>`const load = async (n) => n; const d = await load(1);`<br>`<p>{d}</p><button onclick={load}>load</button>` | `compiler options: {"experimental":{"async":true}}`<br>`const load = async (n) => n;`<br>`<p>{count}</p><button onclick={load}>load</button>` | `$.run` | ❌ |
| `<svelte:boundary>` with `pending` | `compiler options: {"experimental":{"async":true}}`<br>`<svelte:boundary><p>x</p>{#snippet pending()}<b>y</b>{/snippet}</svelte:boundary>` | `compiler options: {"experimental":{"async":true}}`<br>`<p>x</p><b>y</b>` | `$.boundary` | ❌ |
| `fork` | `compiler options: {"experimental":{"async":true}}`<br>`import { fork } from 'svelte'; const f = () => fork(() => { count++; }).commit();`<br>`<button onclick={f}>f</button>` | `compiler options: {"experimental":{"async":true}}`<br>`const f = () => { count++; };`<br>`<button onclick={f}>f</button>` | `fork` | ❌ |
| `hydratable`, on top of `await` and `hydrate` | `compiler options: {"experimental":{"async":true}}`<br>`import { hydrate } from 'svelte'; import App from './App.svelte'; hydrate(App, { target: document.body });`<br>`import { hydratable } from 'svelte'; const load = async (n) => n; const d = await hydratable('k', () => load(1));`<br>`<p>{d}</p>` | `compiler options: {"experimental":{"async":true}}`<br>`import { hydrate } from 'svelte'; import App from './App.svelte'; hydrate(App, { target: document.body });`<br>`const load = async (n) => n; const d = await load(1);`<br>`<p>{d}</p>` | `hydratable` | ❌ |
| `for await` at the top level of a component | `compiler options: {"experimental":{"async":true}}`<br>`async function* all() { yield 1; } for await (const n of all()) console.log(n);` | `compiler options: {"experimental":{"async":true}}`<br>`async function* all() { yield 1; } all().next().then(console.log);` | `$.run`, `$.save_context`, `$.for_await`, `$.unsave` | ❌ |

## Legacy mode and deprecated syntax

The first row is what legacy mode costs a page that does nothing else with it. The others are on top of that. Where a page has `on:click`, its first two buttons use that as well, because Svelte does not allow both kinds in one component.

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| Legacy mode itself | `compiler options: {"runes":false}` | nothing | `$.mutable_source`, `$.init`, `svelte/internal/flags/legacy` | ❌ |
| `$:` | `compiler options: {"runes":false}`<br>`let d; $: d = count * 2;`<br>`<p>{d}</p>` | `compiler options: {"runes":false}`<br>`<p>{count * 2}</p>` | `$.legacy_pre_effect`, `$.legacy_pre_effect_reset` | ❌ |
| `export let` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <script>export let value;</script><p>{value}</p>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>let value = Math.random();</script><p>{value}</p>` | `$.prop` | ❌ |
| `bind:value` on a component, on top of `export let` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child bind:value={count} />`<br>`Child.svelte: <script>export let value;</script><button onclick={() => value++}>{value}</button>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <script>export let value;</script><button onclick={() => value++}>{value}</button>` |  | ❌ |
| `$$props` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <p>{$$props.value}</p>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>let value = Math.random();</script><p>{value}</p>` | `$.legacy_rest_props`, `$.deep_read_state`, `$.untrack` | ❌ |
| `$$restProps` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <p>{$$restProps.value}</p>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>let value = Math.random();</script><p>{value}</p>` | `$.legacy_rest_props`, `$.deep_read_state`, `$.untrack` | ❌ |
| `on:click`, in place of `onclick` | `compiler options: {"runes":false}`<br>`<button on:click={() => count++}>x</button>` | `compiler options: {"runes":false}`<br>`<button onclick={() => count++}>x</button>` | `$.event` | ❌ |
| `on:click\|preventDefault`, on top of `on:click` | `compiler options: {"runes":false}`<br>`<button on:click\|preventDefault={() => count++}>x</button>` | `compiler options: {"runes":false}`<br>`<button on:click={() => count++}>x</button>` | `$.preventDefault` | ❌ |
| `on:click` without a handler (forwarding), on top of `on:click` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <button on:click>x</button>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <button>x</button>` | `$.bubble_event` | ❌ |
| `createEventDispatcher` and `on:done` on a component | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child on:done={() => count++} />`<br>`Child.svelte: <script>import { createEventDispatcher } from 'svelte'; const send = createEventDispatcher();</script><button onclick={() => send('done')}>x</button>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <button onclick={() => console.log('done')}>x</button>` | `createEventDispatcher` | ❌ |
| `<slot>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child><b>x</b></Child>`<br>`Child.svelte: <p><slot /></p>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <p><b>x</b></p>` | `$.child`, `$.slot`, `$.reset` | ❌ |
| `<slot name="...">` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child><b slot="a">x</b></Child>`<br>`Child.svelte: <p><slot name="a" /></p>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <p><b>x</b></p>` | `$.child`, `$.slot`, `$.reset` | ❌ |
| `<svelte:fragment slot="...">`, on top of `<slot name="...">` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child><svelte:fragment slot="a"><b>x</b></svelte:fragment></Child>`<br>`Child.svelte: <p><slot name="a" /></p>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child><b slot="a">x</b></Child>`<br>`Child.svelte: <p><slot name="a" /></p>` |  | ❌ |
| `$$slots`, on top of `<slot>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child><b>x</b></Child>`<br>`Child.svelte: <p><slot />{$$slots.a}</p>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child><b>x</b></Child>`<br>`Child.svelte: <script>let n = Math.random();</script><p><slot />{n}</p>` | `$.sanitize_slots`, `$.untrack` | ❌ |
| `let:`, on top of `<slot>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child let:n><b>{n}</b></Child>`<br>`Child.svelte: <p><slot n={1} /></p>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child><b>{count}</b></Child>`<br>`Child.svelte: <p><slot /></p>` | `$.invalid_default_snippet`, `$.derived_safe_equal` | ❌ |
| `<svelte:component>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<svelte:component this={count ? Child : null} />`<br>`Child.svelte: <p>x</p>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <p>x</p>` | `$.component` | ❌ |
| `<svelte:self>`, on top of `{#if}` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>let n = Math.random();</script>{#if n > 0.5}<svelte:self />{/if}` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child />`<br>`Child.svelte: <script>import Self from './Child.svelte'; let n = Math.random();</script>{#if n > 0.5}<Self />{/if}` |  | ❌ |
| `accessors`, on top of `export let` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <svelte:options accessors /><script>export let value;</script><p>{value}</p>` | `compiler options: {"runes":false}`<br>`import Child from './Child.svelte';`<br>`<Child value={count} />`<br>`Child.svelte: <script>export let value;</script><p>{value}</p>` | `$.flush` | ❌ |
| `beforeUpdate` | `compiler options: {"runes":false}`<br>`import { beforeUpdate } from 'svelte'; beforeUpdate(() => { console.log(1); });` | `compiler options: {"runes":false}`<br>`console.log(1);` | `beforeUpdate` | ❌ |
| `afterUpdate` | `compiler options: {"runes":false}`<br>`import { afterUpdate } from 'svelte'; afterUpdate(() => { console.log(1); });` | `compiler options: {"runes":false}`<br>`console.log(1);` | `afterUpdate` | ❌ |

## `svelte/legacy` and other deprecated API

In runes mode, on the same page as everything before legacy mode. Where a row names several, the first one is measured.

| Feature | With it | Without it | What it calls | svelte-lite |
| --- | --- | --- | --- | :-: |
| `createClassComponent`, in place of `mount` | `import { createClassComponent } from 'svelte/legacy'; import App from './App.svelte'; createClassComponent({ component: App, target: document.body });` | nothing | `createClassComponent` | ❌ |
| `asClassComponent`, in place of `mount` | `import { asClassComponent } from 'svelte/legacy'; import App from './App.svelte'; const C = asClassComponent(App); new C({ target: document.body });` | nothing | `asClassComponent` | ❌ |
| `run` | `import { run } from 'svelte/legacy'; run(() => { console.log(count); });` | `console.log(count);` | `run` | ❌ |
| `handlers` | `import { handlers } from 'svelte/legacy';`<br>`<p onclick={handlers(() => count++, () => count++)}>x</p>` | `<p onclick={() => { count++; count++; }}>x</p>` | `$.derived`, `handlers` | ❌ |
| `createBubbler` | `import { createBubbler } from 'svelte/legacy'; const bubble = createBubbler();`<br>`<p onclick={bubble('click')}>x</p>` | `<p onclick={() => count++}>x</p>` | `$.derived`, `createBubbler` | ❌ |
| `preventDefault`, `stopPropagation`, `stopImmediatePropagation`, `once`, `self`, `trusted` | `import { preventDefault } from 'svelte/legacy';`<br>`<p onclick={preventDefault(() => count++)}>x</p>` | `<p onclick={() => count++}>x</p>` | `$.derived`, `preventDefault` | ❌ |
| `passive`, `nonpassive`, on top of `use:` | `import { passive } from 'svelte/legacy'; const f = () => count++;`<br>`<p use:passive={['click', () => f]}>x</p><button onclick={f}>f</button>` | `const f = () => count++; const act = (node, options) => {};`<br>`<p use:act={['click', () => f]}>x</p><button onclick={f}>f</button>` | `passive` | ❌ |
| `spring` of `svelte/motion` | `import { spring } from 'svelte/motion'; const s = spring(0); s.subscribe(console.log);` | `console.log(0);` | `spring` | ❌ |
| `tweened` of `svelte/motion` | `import { tweened } from 'svelte/motion'; const s = tweened(0); s.subscribe(console.log);` | `console.log(0);` | `tweened` | ❌ |
| `compatibility.componentApi: 4` | `compiler options: {"compatibility":{"componentApi":4}}` | nothing | `$.update_legacy_props`, `$.add_legacy_event_listener`, `createClassComponent` | ❌ |
