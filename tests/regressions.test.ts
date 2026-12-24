/**
 * Bugs of the client runtime that Svelte's suite does not have a test for. Each case is a
 * component that is compiled and bundled for production, like an app, and then runs in jsdom,
 * or in a browser if it is about something that jsdom does not do the way browsers do.
 * What it logs is compared with what Svelte logs: `SVELTE_IMPL=upstream npm run test:unit tests` runs
 * the same cases against Svelte itself, and has to pass as well.
 *
 * The exception is a case with `fails_in_svelte`: a bug that Svelte has too, and that is fixed
 * here. Against Svelte such a case has to fail.
 */
import { afterAll, beforeAll, expect, test } from 'vitest';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { UPSTREAM_PKG, get_impl } from '../harness/paths.ts';
import { chromium, type Browser } from '../harness/playwright.ts';
import { bundle, production } from '../scripts/prod/bundle.ts';

const impl = get_impl();

const { compile } = await import(
	impl === 'lite' ? '../src/compiler/index.ts' : path.join(UPSTREAM_PKG, 'src/compiler/index.js')
);

interface Case {
	/** The components by file name. `App.svelte` is the one that is mounted */
	files: Record<string, string>;
	/** Elements to click, each followed by a flush, and `await` to wait for a tick */
	steps: string[];
	logs: unknown[];
	/**
	 * Run in the headless browser that the browser suite uses (the engine in `TEST_BROWSER`, or
	 * else Chromium), not in jsdom
	 */
	browser?: true;
	/**
	 * For a bug that Svelte has as well, at the version in `vendor/`: what goes wrong there. Such a
	 * case cannot pass against Svelte, which every other case has to. Against Svelte it is expected
	 * to fail instead, so that the run says so once Svelte has fixed the bug and this can go
	 */
	fails_in_svelte?: string;
}

const cases: Record<string, Case> = {
	'a handler next to a `bind:` sees the new value': {
		files: {
			'App.svelte': `
				<script>
					let text = $state('a');
					let choice = $state('a');
					let html = $state('a');
					let content = $state('a');
					const rest = () => ({});

					function change(id, event, property) {
						const node = document.getElementById(id);
						node[property] = 'b';
						node.dispatchEvent(new Event(event, { bubbles: true }));
					}
				</script>
				<button onclick={() => {
					change('text', 'input', 'value');
					change('choice', 'change', 'value');
					change('html', 'input', 'innerHTML');
					change('content', 'input', 'textContent');
				}}>change</button>
				<input id="text" oninput={() => console.log('text', text)} {...rest()} bind:value={text}>
				<select id="choice" onchange={() => console.log('choice', choice)} bind:value={choice}>
					<option>a</option><option>b</option>
				</select>
				<div id="html" contenteditable="true" oninput={() => console.log('html', html)} bind:innerHTML={html}></div>
				<div id="content" contenteditable="true" oninput={() => console.log('content', content)} bind:textContent={content}></div>`
		},
		steps: ['button'],
		logs: ['text', 'b', 'choice', 'b', 'html', 'b', 'content', 'b']
	},

	'an input shows what the setter of its `bind:value` made of what was typed': {
		files: {
			'App.svelte': `
				<script>
					let digits = $state('12');
					let upper = $state('AB');
					let volume = $state(50);
					let items = $state(['ab']);

					// what a browser does when something is typed, which leaves the caret behind it
					function type(value, caret) {
						const node = document.activeElement;
						node.value = value;
						if (caret) node.setSelectionRange(caret, caret);
						node.dispatchEvent(new Event('input', { bubbles: true }));
					}
					const focus = (event) => event.currentTarget.nextElementSibling.focus();
					function log() {
						const { value, selectionStart } = document.activeElement;
						console.log(value, selectionStart);
					}
				</script>
				<button id="refused" onclick={(e) => { focus(e); type('1x2', 2); }}>type</button>
				<input bind:value={() => digits, (v) => (digits = v.replace(/\\D/g, ''))}>
				<button id="changed" onclick={(e) => { focus(e); type('AxB', 2); }}>type</button>
				<input bind:value={() => upper, (v) => (upper = v.toUpperCase())}>
				{#each items as item, i}
					<button id="item" onclick={(e) => { focus(e); type('abc', 3); }}>type</button>
					<input bind:value={() => item, (v) => (items[i] = v.slice(0, 2))}>
				{/each}
				<button id="range" onclick={(e) => { focus(e); type(80); }}>type</button>
				<input type="range" bind:value={() => volume, (v) => (volume = Math.min(v, 50))}>
				<i onclick={log}>log</i>
				<b onclick={() => console.log(digits, upper, items[0], volume)}>state</b>`
		},
		steps: [
			...['#refused', 'await', 'i', '#changed', 'await', 'i'],
			...['#item', 'await', 'i', '#range', 'await', 'i', 'b']
		],
		// the caret stays where it was, as far as there is text
		logs: ['12', 2, 'AXB', 2, 'ab', 2, '50', null, '12', 'AXB', 'ab', 50]
	},

	'the caret stays where an app puts it when the setter of its `bind:value` changes what was typed': {
		files: {
			'App.svelte': `
				<script>
					import { flushSync } from 'svelte';
					const group = (s) => s.replace(/\\D/g, '').replace(/(\\d{4})(?=\\d)/g, '$1 ');
					let fields = $state(['1234 5678', '1234 5678', '1234 5678', '12']);
					let nodes = [];
					let caret = null;

					function type(i, value, at) {
						nodes[i].focus();
						nodes[i].value = value;
						nodes[i].setSelectionRange(at, at);
						nodes[i].dispatchEvent(new Event('input', { bubbles: true }));
					}
					$effect(() => {
						fields[0];
						if (caret !== null) nodes[0].setSelectionRange(caret, caret);
					});
					const log = () => {
						const node = document.activeElement;
						console.log(node.value, node.selectionStart);
					};
				</script>
				<button id="effect" onclick={() => { caret = 6; type(0, '12349 5678', 5); }}>type</button>
				<input bind:this={nodes[0]} bind:value={() => fields[0], (v) => (fields[0] = group(v))}>
				<button id="setter" onclick={() => type(1, '12349 5678', 5)}>type</button>
				<input bind:this={nodes[1]} bind:value={() => fields[1], (v) => {
					fields[1] = nodes[1].value = group(v);
					nodes[1].setSelectionRange(6, 6);
				}}>
				<button id="later" onclick={() => { type(2, '12349 5678', 5); queueMicrotask(() => nodes[2].setSelectionRange(6, 6)); }}>type</button>
				<input bind:this={nodes[2]} bind:value={() => fields[2], (v) => (fields[2] = group(v))}>
				<button id="twice" onclick={() => { type(3, '1x2', 2); type(3, '12345', 5); }}>type</button>
				<input bind:this={nodes[3]} bind:value={() => fields[3], (v) => (fields[3] = v.replace(/\\D/g, ''))}>
				<i onclick={log}>log</i>`
		},
		steps: [
			...['#effect', 'await', 'i', '#setter', 'await', 'i'],
			...['#later', 'await', 'i', '#twice', 'await', 'i']
		],
		logs: ['1234 9567 8', 6, '1234 9567 8', 6, '1234 9567 8', 6, '12345', 5]
	},

	'an input with a spread has its `value`, and not its `defaultValue`, whatever comes first': {
		files: {
			'App.svelte': `
				<script>
					let empty = $state.raw({ value: '', defaultValue: 'd' });
					const fields = () => [...document.querySelectorAll('input, textarea')];
					const log = () => console.log(fields().map((f) => (f.type === 'checkbox' ? f.checked : f.value)).join());
				</script>
				<button onclick={log}>log</button>
				<i onclick={() => (empty = { value: '', defaultValue: 'e' })}>change</i>
				<input {...empty}><textarea {...empty}></textarea>
				<input {...{ defaultValue: 'd', value: '' }}>
				<input {...{ value: 'a', defaultValue: 'a' }}>
				<input {...{ defaultvalue: 'd', value: undefined }}>
				<input {...{ defaultValue: 'd', VALUE: undefined }}>
				<input type="checkbox" {...{ defaultchecked: true, checked: undefined }}>
				<input type="checkbox" {...{ checked: false, defaultChecked: true }}>`
		},
		steps: ['button', 'i', 'button'],
		logs: [',,,a,d,d,true,false', ',,,a,d,d,true,false']
	},

	'`defaultValue` and `defaultChecked` in a spread are what an input starts with and resets to': {
		files: {
			'App.svelte': `
				<script>
					import Field from './Field.svelte';
					const fields = () => [...document.querySelectorAll('input, textarea')];
					const log = () => console.log(fields().map((f) => (f.type === 'checkbox' ? f.checked : f.value)).join());
				</script>
				<button onclick={log}>log</button>
				<i onclick={() => fields().forEach((f) => { f.value = 'typed'; f.checked = !f.checked; })}>type</i>
				<b onclick={() => document.querySelector('form').reset()}>reset</b>
				<form>
					<Field defaultValue="a" />
					<Field defaultValue="b" value={undefined} />
					<Field value="c" defaultValue="d" />
					<Field area defaultValue="e" />
					<Field type="checkbox" defaultChecked />
					<Field type="checkbox" defaultChecked checked={undefined} />
				</form>`,
			'Field.svelte': `
				<script>
					let { area, ...rest } = $props();
				</script>
				{#if area}<textarea {...rest}></textarea>{:else}<input {...rest}>{/if}`
		},
		steps: ['button', 'i', 'button', 'b', 'button'],
		logs: ['a,b,c,e,true,true', 'typed,typed,typed,typed,false,false', 'a,b,d,e,true,true']
	},

	'the `update` of an action sees the DOM of the same change': {
		files: {
			'App.svelte': `
				<script>
					import { fromAction } from 'svelte/attachments';
					let n = $state(0);
					const log = (node) => ({
						update: (v) => console.log(v, node.textContent, document.querySelector('b')?.textContent)
					});
				</script>
				<button onclick={() => n++}>+</button>
				<p use:log={n}>{n}</p>
				<p {@attach fromAction(log, () => n)}>{n}</p>
				{#if n}<b>{n}</b>{/if}`
		},
		steps: ['button'],
		logs: [1, '1', '1', 1, '1', '1']
	},

	'a cleanup gets the value that a derived has, and not a new one': {
		files: {
			'App.svelte': `
				<script>
					import Child from './Child.svelte';
					let show = $state(true);
				</script>
				<button onclick={() => (show = false)}>hide</button>
				{#if show}<Child />{/if}`,
			'Child.svelte': `
				<script>
					let n = 0;
					let url = $state('a');
					let connection = $derived({ url, id: ++n });
					$effect(() => {
						console.log('open', connection.id);
						return () => console.log('close', connection.id);
					});
				</script>
				<i onclick={() => (url = 'b')}>change</i>`
		},
		steps: ['button'],
		logs: ['open', 1, 'close', 1]
	},

	'a cleanup sees the value that was assigned to a derived': {
		files: {
			'App.svelte': `
				<script>
					import Child from './Child.svelte';
					let show = $state(true);
					let value = $state('original');
				</script>
				<button onclick={() => { value = 'new'; show = false; }}>hide</button>
				{#if show}<Child {value} />{/if}`,
			'Child.svelte': `
				<script>
					import { onDestroy } from 'svelte';
					let { value } = $props();
					let draft = $derived(value);
					onDestroy(() => console.log(draft));
				</script>
				<i onclick={() => (draft = 'edited')}>edit</i>`
		},
		steps: ['i', 'button'],
		logs: ['edited']
	},

	'a cleanup sees what a derived would have been before it was assigned to': {
		files: {
			'App.svelte': `
				<script>
					let count = $state(1);
					let double = $derived(count * 2);
					let runs = $state(0);
					$effect(() => {
						runs;
						return () => console.log(double);
					});
				</script>
				<button onclick={() => { double = 10; runs++; }}>assign</button>`
		},
		steps: ['button', 'button'],
		logs: [2, 10]
	},

	'an assignment to a derived holds when what it depends on changed before': {
		files: {
			'App.svelte': `
				<script>
					let count = $state(1);
					let double = $derived(count * 2);
					let draft = $derived(double);
				</script>
				<button onclick={() => { count = 5; draft = 'edited'; }}>assign</button>
				<i onclick={() => count++}>change</i>
				<b onclick={() => console.log(draft)}>read</b>`
		},
		steps: ['b', 'button', 'b', 'i', 'b'],
		logs: [2, 'edited', 12]
	},

	'a cleanup can read a derived that handles the error of another one': {
		files: {
			'App.svelte': `
				<script>
					let show = $state(true);
					let risky = $derived.by(() => { throw new Error('risky'); });
					let safe = $derived.by(() => { try { return risky; } catch { return 'fallback'; } });
					$effect(() => {
						if (show && safe) return () => console.log(safe);
					});
				</script>
				<button onclick={() => (show = false)}>hide</button>`
		},
		steps: ['button'],
		logs: ['fallback']
	},

	'an effect runs again when a derived that threw as it was read again has recovered': {
		files: {
			'App.svelte': `
				<script>
					import Child from './Child.svelte';
					let count = $state(0);
					let show = $state(true);
					let same = $derived(count);
					let odd = $derived.by(() => { if (same === 1) throw new Error('one'); return same; });
				</script>
				<button onclick={() => (show = !show)}>toggle</button>
				<b onclick={() => count++}>count</b>
				{#if show}<Child get={() => odd} />{/if}`,
			'Child.svelte': `
				<script>
					let { get } = $props();
					$effect(() => {
						try { console.log(get()); } catch { console.log('error'); }
					});
				</script>`
		},
		steps: ['button', 'b', 'button', 'b'],
		logs: [0, 'error', 2]
	},

	'an effect runs again when a derived whose first run threw has recovered': {
		files: {
			'App.svelte': `
				<script>
					let count = $state(0);
					let derived = $derived.by(() => { if (count === 0) throw new Error('zero'); return count; });
					try { derived; } catch {}
					$effect(() => {
						try { console.log(derived); } catch { console.log('error'); }
					});
				</script>
				<button onclick={() => count++}>count</button>`
		},
		steps: ['button'],
		logs: ['error', 1]
	},

	'a prop that was assigned to follows the parent again, also in a cleanup': {
		files: {
			'App.svelte': `
				<script>
					import Child from './Child.svelte';
					let show = $state(true);
					let value = $state('original');
				</script>
				<b onclick={() => (value = 'later')}>change</b>
				<button onclick={() => { value = 'new'; show = false; }}>hide</button>
				{#if show}<Child {value} />{/if}`,
			'Child.svelte': `
				<script>
					import { onDestroy } from 'svelte';
					let { value = 'default' } = $props();
					onDestroy(() => console.log(value));
				</script>
				<i onclick={() => (value = 'edited')}>edit</i>`
		},
		steps: ['i', 'b', 'button'],
		logs: ['later']
	},

	'a component that is unmounted outside of a flush sees the state as it is': {
		files: {
			'App.svelte': `
				<script>
					import { mount, unmount } from 'svelte';
					import Child from './Child.svelte';
					let current = $state('initial');
					const target = document.createElement('div');
					const child = (destroy) => mount(Child, { target, props: { destroy } });
					const a = child(() => (current = null));
					const b = child(() => console.log(current));
				</script>
				<button onclick={() => { current = 'x'; unmount(a); current = 'y'; unmount(b); }}>unmount</button>`,
			'Child.svelte': `
				<script>
					import { onDestroy } from 'svelte';
					let { destroy } = $props();
					onDestroy(() => destroy());
				</script>`
		},
		steps: ['button', 'await'],
		logs: ['y']
	},

	'a derived that was read while its component was going away is not stuck': {
		files: {
			'App.svelte': `
				<script>
					import { fade } from 'svelte/transition';
					import Child from './Child.svelte';
					let show = $state(true);
					let count = $state(0);
					let read;
				</script>
				<button onclick={() => (show = false)}>hide</button>
				<b onclick={() => { count = 1; show = true; read(); }}>show</b>
				<u onclick={() => console.log(read())}>read</u>
				{#if show}
					<div out:fade><Child {count} expose={(fn) => (read = fn)} /></div>
				{/if}`,
			'Child.svelte': `
				<script>
					let { count, expose } = $props();
					let double = $derived(count * 2);
					expose(() => double);
				</script>`
		},
		steps: ['u', 'button', 'b', 'u'],
		logs: [0, 2]
	},

	'an element at the top level of a mounted component plays its intro': {
		files: {
			'App.svelte': `
				<script>
					import Child from './Child.svelte';
					let show = $state(true);
					const play = (node, name) => (console.log(name), {});
				</script>
				<Child />
				<p in:play={'at the top level'}>x</p>
				{#if show}<p in:play={'in a block'}>x</p>{/if}`,
			'Child.svelte': `
				<script>
					const play = (node, name) => (console.log(name), {});
				</script>
				<p transition:play={'of a child'}>x</p>`
		},
		steps: [],
		logs: ['of a child', 'at the top level']
	},

	'a component that is mounted from inside another one plays its intros': {
		files: {
			'App.svelte': `
				<script>
					import { mount } from 'svelte';
					import Child from './Child.svelte';
					const target = document.createElement('div');
					const child = (name, intro) => mount(Child, { target, props: { name }, intro });
					child('from the script');
					child('without intro', false);
					$effect(() => {
						child('from an effect');
					});
				</script>
				<button onclick={() => child('from a handler')}>mount</button>`,
			'Child.svelte': `
				<script>
					let { name } = $props();
					const play = (node, name) => (console.log(name), {});
				</script>
				<p in:play={name}>x</p>`
		},
		steps: ['button'],
		logs: ['from the script', 'from an effect', 'from a handler']
	},

	'an element at the top level of a component plays its outro at an unmount with `outro`': {
		files: {
			'App.svelte': `
				<script>
					import { mount, unmount } from 'svelte';
					import Child from './Child.svelte';
					const target = document.createElement('div');
					const child = (name) => mount(Child, { target, props: { name } });
					const a = child('with outro');
					const b = child('without outro');
				</script>
				<button onclick={() => { unmount(a, { outro: true }); unmount(b); }}>unmount</button>`,
			'Child.svelte': `
				<script>
					let { name } = $props();
					let show = $state(true);
					const play = (node, name) => (console.log(name), {});
				</script>
				<p out:play={name}>x</p>
				{#if show}<p out:play={name + ', in a block'}>x</p>{/if}`
		},
		steps: ['button'],
		logs: ['with outro']
	},

	'a flush from the teardown of a list item does not run the items that go with it': {
		files: {
			'App.svelte': `
				<script>
					import Item from './Item.svelte';
					let items = $state([1, 2, 3]);
					let gone = $state(0);
				</script>
				<button onclick={() => (items = [])}>clear</button>
				{#each items as item (item)}<Item {item} {gone} ongone={() => gone++} />{/each}`,
			'Item.svelte': `
				<script>
					import { flushSync } from 'svelte';
					let { item, gone, ongone } = $props();
					$effect(() => {
						console.log('effect', item, gone);
						return () => {
							console.log('cleanup', item);
							ongone();
							flushSync();
						};
					});
				</script>`
		},
		steps: ['button'],
		logs: ['effect', 1, 0, 'effect', 2, 0, 'effect', 3, 0, 'cleanup', 1, 'cleanup', 2, 'cleanup', 3]
	},

	'a list that is the only child of its element is not emptied while an item is still on its way out': {
		fails_in_svelte:
			'When the rest of the list goes at once, `{#each}` empties the element, and the item that is ' +
			'still playing its outro goes with it. What is added after that ends up next to the node ' +
			'that was removed, and not in the document: the list stays blank',
		files: {
			'App.svelte': `
				<script>
					let items = $state.raw([1, 2]);
					const steps = [[2], [], [3, 4]];
					const slow = () => ({ duration: 100 });
				</script>
				<button onclick={() => (items = steps.shift())}>next</button>
				<i onclick={() => console.log(document.querySelector('ul').textContent)}>read</i>
				<ul>{#each items as item (item)}{#if item === 1}<li out:slow|global>{item}</li>{:else}<li>{item}</li>{/if}{/each}</ul>`
		},
		steps: ['button', 'i', 'button', 'i', 'button', 'i'],
		logs: ['12', '1', '341']
	},

	'nor while its `{:else}` is on its way out': {
		fails_in_svelte:
			'The same, with the `{:else}` as what is still playing its outro when the list is emptied again',
		files: {
			'App.svelte': `
				<script>
					let items = $state.raw([]);
					const steps = [[1], [], [2, 3]];
					const slow = () => ({ duration: 100 });
				</script>
				<button onclick={() => (items = steps.shift())}>next</button>
				<i onclick={() => console.log(document.querySelector('ul').textContent)}>read</i>
				<ul>{#each items as item (item)}<li>{item}</li>{:else}<li out:slow>none</li>{/each}</ul>`
		},
		steps: ['button', 'i', 'button', 'i', 'button', 'i'],
		logs: ['1none', 'none', '23none']
	},

	'what `in`, a read and a descriptor leave behind in a proxy': {
		files: {
			'App.svelte': `
				<script>
					const raw = {};
					const object = $state({ n: 1 });
					const order = $state({ a: 1 });
					const fresh = $state({ nested: raw });

					// a key that is not there, read outside of an effect: it comes first among the
					// keys that are added later, whichever of them is written first
					order.z;

					// a name that is only inherited: the effect does not depend on it
					$effect(() => {
						console.log('in', 'toString' in object);
					});
				</script>
				<button onclick={() => {
					object.toString = () => 'x';
					order.y = 1;
					order.z = 1;
					console.log(Object.keys(order).join());
					// a property that was never read: the descriptor has the value itself
					console.log(Object.getOwnPropertyDescriptor(fresh, 'nested').value === raw);
				}}>go</button>`
		},
		steps: ['button'],
		logs: ['in', true, 'a,z,y', true]
	},

	'a spread takes an attribute away that it has as `undefined`, whoever set it': {
		files: {
			'App.svelte': `
				<script>
					let n = $state(0);
					const elsewhere = (node) => node.setAttribute('title', 'elsewhere');
					const read = () => {
						const p = document.querySelector('p');
						console.log(p.getAttribute('title'), p.getAttribute('lang'), p.getAttribute('data-n'));
					};
				</script>
				<button onclick={() => n++}>next</button>
				<i onclick={read}>read</i>
				<p {...{ title: undefined, lang: n ? undefined : 'en', 'data-n': n }} {@attach elsewhere}>x</p>`
		},
		steps: ['i', 'button', 'i'],
		logs: ['elsewhere', 'en', '0', null, null, '1']
	},

	'a spread finds the property of a boolean in whatever case its key is written': {
		files: {
			'App.svelte': `
				<script>
					let on = $state(true);
					const read = () => {
						const input = document.querySelector('input');
						const form = document.querySelector('form');
						console.log(input.readOnly, input.hasAttribute('readonly'), form.noValidate, input.required);
					};
				</script>
				<button onclick={() => (on = !on)}>toggle</button>
				<i onclick={read}>read</i>
				<form {...{ NOVALIDATE: on }}><input {...{ readonly: on, REQUIRED: !on }} /></form>`
		},
		steps: ['i', 'button', 'i'],
		logs: [true, true, true, false, false, false, false, true]
	},

	'the values of a checkbox group are in the order of the document, also for an input that is added later': {
		files: {
			'App.svelte': `
				<script>
					let picked = $state([]);
					let more = $state(false);
				</script>
				<button onclick={() => (more = true)}>more</button>
				<i onclick={() => console.log(picked.join())}>read</i>
				{#if more}<input type="checkbox" id="first" bind:group={picked} value="first" />{/if}
				{#each ['a', 'b', 'c'] as item}<input type="checkbox" id={item} bind:group={picked} value={item} />{/each}`
		},
		steps: ['#c', '#a', 'i', 'button', '#first', 'i', '#b', 'i'],
		logs: ['a,c', 'first,a,c', 'first,a,b,c']
	},

	'an `xlink:` attribute is in its namespace, also when its name comes from a spread': {
		files: {
			'App.svelte': `
				<script>
					let href = $state('#a');
					let rest = $derived({ 'xlink:href': href === '#c' ? null : href, x: 1 });
					const ns = 'http://www.w3.org/1999/xlink';
					const read = (id) => {
						const node = document.getElementById(id);
						console.log(node.getAttributeNS(ns, 'href'), node.getAttribute('xlink:href'));
					};
				</script>
				<button onclick={() => (href = href === '#a' ? '#b' : '#c')}>change</button>
				<i onclick={() => { read('static'); read('dynamic'); read('spread'); }}>read</i>
				<svg>
					<use id="static" xlink:href="#a" />
					<use id="dynamic" xlink:href={href} />
					<use id="spread" {...rest} />
				</svg>`
		},
		steps: ['i', 'button', 'i', 'button', 'i'],
		logs: [
			...['#a', '#a', '#a', '#a', '#a', '#a'],
			...['#a', '#a', '#b', '#b', '#b', '#b'],
			...['#a', '#a', '#c', '#c', null, null]
		]
	},

	// (jsdom does not take `margin-top` out of `margin: 1em` when the property is removed, which is
	// what a browser does, and does not let `!important` win)
	'a `style:` directive takes out the declaration of its property in the attribute, and no more': {
		browser: true,
		files: {
			'App.svelte': `
				<script>
					let top = $state(null);
					const read = (id) => document.getElementById(id).style;
				</script>
				<button onclick={() => (top = top ? null : '2px')}>toggle</button>
				<i onclick={() => console.log(
					read('a').marginTop, read('a').marginLeft,
					read('b').marginTop,
					read('c').marginTop, read('c').marginBottom, read('c').color,
					read('d').marginTop
				)}>read</i>
				<p id="a" style="margin: 1em" style:margin-top={top}></p>
				<p id="b" style="margin: 1em !important" style:margin-top={top}></p>
				<p id="c" style="COLOR: green; margin: 1em" style:color={top && 'red'} style:margin-top="4px" style:margin-bottom={top}></p>
				<p id="d" style="margin: 1em !important" style:margin-top="4px" style:color={top && 'red'}></p>`
		},
		steps: ['i', 'button', 'i', 'button', 'i'],
		logs: [
			...['1em', '1em', '1em', '4px', '1em', '', '1em'],
			...['2px', '1em', '2px', '4px', '2px', 'red', '1em'],
			...['', '1em', '', '4px', '', '', '1em']
		]
	}
};

const APP = '/__app__/';
const names = Object.keys(cases);

/** All of the cases in one bundle, which the page evaluates once per case */
let code: string;

beforeAll(async () => {
	const files = new Map<string, string>();

	const imports = names.map((name, i) => {
		for (const [file, source] of Object.entries(cases[name].files)) {
			const options = { filename: file, generate: 'client', dev: false, runes: true };
			files.set(`${APP}${i}/${file}`, compile(source, options).js.code);
		}

		return `import App${i} from './${i}/App.svelte';`;
	});

	files.set(
		`${APP}entry.js`,
		`import { flushSync, mount, tick } from 'svelte';
		${imports.join('\n')}
		window.__app = { flushSync, mount, tick, apps: [${names.map((_, i) => `App${i}`)}] };`
	);

	const { chunk } = await bundle(`${APP}entry.js`, [
		{
			name: 'regressions',
			resolveId(id, importer) {
				if (id.startsWith(APP)) return id;
				if (importer?.startsWith(APP) && id.startsWith('.')) {
					return path.posix.join(path.posix.dirname(importer), id);
				}
			},
			load: (id) => files.get(id)
		},
		production(impl)
	]);

	code = `(() => {${chunk.code}})()`;
});

/** Mounts a case and goes through its steps. Runs in the page, so it can only use what it is given */
async function run({ index, steps }: { index: number; steps: string[] }) {
	const { flushSync, mount, tick, apps } = (window as any).__app;

	mount(apps[index], { target: document.body });
	flushSync();

	for (const step of steps) {
		if (step === 'await') await tick();
		else flushSync(() => document.querySelector<HTMLElement>(step)!.click());
	}
}

let browser: Browser | undefined;

afterAll(() => browser?.close());

async function run_in_browser(index: number, steps: string[]) {
	browser ??= await chromium.launch();
	const page = await browser.newPage();

	try {
		await page.addScriptTag({
			content: `window.__logs = []; console.log = (...args) => void window.__logs.push(...args); ${code}`
		});
		await page.evaluate(run, { index, steps });

		return await page.evaluate(() => (window as any).__logs as unknown[]);
	} finally {
		await page.close();
	}
}

async function run_in_jsdom(index: number, steps: string[]) {
	const { window } = new JSDOM('', { runScripts: 'outside-only', pretendToBeVisual: true });
	const logs: unknown[] = [];

	window.console.log = (...args: unknown[]) => void logs.push(...args);
	// jsdom has no web animations. These never finish, so that what has an outro stays
	window.Element.prototype.animate = () => ({ cancel() {}, currentTime: 0 }) as unknown as Animation;
	window.eval(code);

	await window.eval(`(${run})(${JSON.stringify({ index, steps })})`);
	window.close();

	return logs;
}

for (const [index, name] of names.entries()) {
	const { steps, logs: expected, browser, fails_in_svelte } = cases[name];

	// (`test.fails` passes if the test fails, and fails if it passes)
	const run_test = fails_in_svelte && impl === 'upstream' ? test.fails : test;

	run_test(name, async () => {
		expect(await (browser ? run_in_browser : run_in_jsdom)(index, steps)).toEqual(expected);
	});
}
