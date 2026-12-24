# svelte-lite

A lean client runtime for Svelte 5, written in TypeScript. It runs the output of Svelte's own
compiler, leaves out the features that cost every app bytes whether it uses them or not and the
API and syntax that Svelte deprecates, and is measured against Svelte's own test suite, run
unchanged from a pinned checkout of
[sveltejs/svelte](https://github.com/sveltejs/svelte). [What is supported](#what-is-supported)
lists what works, what works differently and what does not.

Only the client runtime is svelte-lite's own. The compiler and the server runtime never reach
the browser, so they are Svelte's, reused as they are.

## Setup

Needs [Node.js](https://nodejs.org) 26, which runs the TypeScript of the scripts as it is, and the
npm that comes with it.

```sh
git clone --recurse-submodules <url>
npm run setup
```

`npm run setup` initialises the submodule, installs dependencies and downloads headless Chromium
for the browser tests. `TEST_BROWSER=firefox npm run setup` downloads that engine as well (or
`webkit`, the one of Safari).

## Commands

| Command | What it does |
| --- | --- |
| `npm run test` | The Svelte suite against svelte-lite |
| `npm run test:upstream` | The same suite against Svelte itself, as a control and baseline |
| `npm run test:prod` | Runs the samples of the main runtime suite as production bundles (`-- --rolldown` builds them as Vite 8 does, `-- --minify` adds terser) |
| `npm run test:types` | Svelte's type tests against svelte-lite, minus the parts that cover custom renderers and the removed API (`SVELTE_IMPL=upstream` for the control) |
| `npm run test:unit` | Unit tests of the harness, the syntax check and the Vite plugin, the regression tests in `tests/`, and the SvelteKit sites in `realworld/`. The sites and one of the regression cases run in the browser that `npm run setup` installs |
| `npm run check` | Type-checks this repo's own code |
| `npm run check:syntax <paths>` | Finds the syntax svelte-lite does not support in `.svelte` files, see [The syntax check](#the-syntax-check) |
| `node check/cross-check.ts` | Compares the syntax check with Svelte's compiler over the components of the suite (`--files` lists them) |
| `npm run size` | Bundle size of small apps, as Vite 8 and as rollup build them, compared with Svelte (`SVELTE_IMPL=upstream` measures the reference) |
| `npm run borrowed` | Lists the client modules that are still Svelte's |
| `npm run scope` | Counts the tests that are out of scope, by the feature left out |

To work on something specific:

```sh
npm run test runtime-runes                           # one suite
FILTER=each-dynamic-html npm run test runtime-runes  # one sample, as in the Svelte repo
FILTER=/each/ npm run test                           # every sample matching a pattern
TEST_BROWSER=webkit npm run test runtime-browser     # the browser suite in Firefox or WebKit
SITE=shop npm run test:unit realworld                # one of the SvelteKit sites
```

Setting `FILTER` also turns on vitest's default reporter, with the full error and stack trace of
every failure. Svelte runs its browser suite in Chromium only. In the other engines a few of its
tests fail with Svelte too, which `harness/browsers.ts` lists. A full run prints a table per
suite, and lists the failing tests that are in scope in `.results/lite-failing.txt`.

On `main` and on pull requests, GitHub Actions runs the browser suite in all three engines, the
whole suite, the production samples with both bundlers, the unit, regression and type tests, and
the SvelteKit sites
(`.github/workflows/ci.yml`).

## Size

`npm run size` compiles a set of small apps, builds each for production with `DEV` off and
reports minified and gzipped bytes. It builds each app twice, because what ships is decided by
what the bundler can prove unused, and bundlers differ in that:

- **Vite 8**: rolldown, which minifies with oxc, with the options that Vite 8 passes to it.
  This is what an app ships: Vite 8 is the setup that svelte-lite supports.
  `vite/size.test.ts` holds it against a build by Vite itself.
- **rollup + terser**, which drops more than rolldown and oxc do.

Run it with `SVELTE_IMPL=upstream` once to measure Svelte itself; after that, measuring
svelte-lite shows the difference per app. `npm run size -- --all` covers about 140 apps that
each add one feature to a counter, which shows what that feature costs when it is used.

Gzipped, against Svelte 5.63.0:

| App | Vite 8 | Svelte | | rollup + terser | Svelte | |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A static page | 1,839 B | 10,534 B | −83% | 1,594 B | 8,907 B | −82% |
| A counter | 4,532 B | 11,588 B | −61% | 2,718 B | 9,954 B | −73% |
| The same, hydrated | 5,017 B | 11,800 B | −57% | 3,193 B | 10,530 B | −70% |
| A keyed list | 5,320 B | 15,013 B | −65% | 5,087 B | 12,975 B | −61% |
| An element with spread attributes | 6,459 B | 16,804 B | −62% | 5,437 B | 14,889 B | −63% |
| A TodoMVC-style app, three components | 8,000 B | 19,356 B | −59% | 7,624 B | 16,810 B | −55% |
| The same with a transition and an animation | 10,474 B | 21,353 B | −51% | 10,039 B | 18,720 B | −46% |

Transitions and animations are the clearest case of paying only for what is used: their
plumbing in effects and `{#each}` is behind two flags that only `transition()` and
`animation()` set, so an app without either carries none of it. Hydration is behind a flag in
the same way. Both bundlers drop what such a flag guards, and `vite/size.test.ts` checks that
they do.

What rolldown does not do, and rollup does, is look at the arguments that a function is called
with. A counter has no `$derived` and no object in `$state`, but on Vite 8 it carries the code
for both, 1.8 kB, because the helpers that the compiler calls for a text and for an assignment
can take an argument that needs it. An app of some size uses both anyway: for the
TodoMVC-style app the two bundlers are 0.4 kB apart.

The savings rely on the bundler dropping what an app does not use, which the test suite never
exercises: it loads the modules one by one, with `DEV` on. `npm run test:prod` closes that gap.
It builds each sample of the runtime-runes suite that can run that way as a production bundle
and runs it in jsdom, with rollup and, with `-- --rolldown`, as Vite 8 builds it.
`scripts/prod/skip.json` lists the samples that cannot, with the reason.

## What is supported

Compared with Svelte 5.63.0:

- ✅ works as in Svelte
- ⚠️ works, with a difference that is described under
  [Behaviour that differs from Svelte](#behaviour-that-differs-from-svelte)
- ❌ not supported, and an error unless the note says otherwise. [What is left out](#what-is-left-out)
  has what to use instead
- ❔ not tested

**Modes and compiler options**

| | | |
| --- | :-: | --- |
| Runes mode | ✅ | Every component is a runes component |
| Legacy mode | ❌ | Also in libraries |
| Server-side rendering and hydration | ✅ | The server runtime is Svelte's own |
| Custom elements (`customElement`) | ✅ | |
| `css: 'injected'`, `fragments: 'tree'` | ✅ | |
| Dev mode, with its errors and warnings, and HMR | ✅ | |
| Errors in production | ⚠️ | A number instead of a name, and misuse is only reported in dev |
| `experimental.async` | ❌ | |
| Custom renderers | ❌ | |
| `compatibility.componentApi: 4` | ❌ | |

**Runes**

| | | |
| --- | :-: | --- |
| `$state`, `$state.raw`, `$state.snapshot` | ✅ | |
| `$derived`, `$derived.by` | ✅ | |
| `$props`, `$props.id`, `$bindable`, `$host` | ✅ | |
| `$inspect`, `$inspect.trace` | ✅ | |
| `$effect`, `$effect.pre`, `$effect.root`, `$effect.tracking` | ⚠️ | When blocks update after a write in an effect, and what a late cleanup reads |
| `$state.eager`, `$effect.pending` | ⚠️ | The value as it is, and always `0`: both are about `experimental.async` |

**Markup**

| | | |
| --- | :-: | --- |
| `{#if}`, `{#key}`, `{#await}`, `{#snippet}`, `{@render}`, `{@html}` | ✅ | |
| `{let ...}`, `{const ...}`, `{@const}`, `{@debug}` | ✅ | |
| `{@attach}` | ✅ | |
| `transition:`, `in:`, `out:`, `animate:` | ✅ | |
| `class={...}` with objects and arrays, `class:` | ✅ | |
| `style:` | ⚠️ | One case, where the `style` attribute sets the same property twice |
| `{#each}` | ⚠️ | Reordering a keyed list moves more elements, and an input in a moved row can lose focus. Some cases around `{:else}` and outros |
| `onclick={...}` and other event attributes | ⚠️ | Not delegated, so the order can differ from native listeners further up |
| `{...spread}` | ⚠️ | No special treatment of inputs, `autofocus` and custom elements, and a few cases with handlers and the names of properties |
| `bind:` | ✅ | |
| `use:` | ⚠️ | No `update` when the parameter is mutated in place |
| `await` in markup, in `$derived` and at the top level of a component | ❌ | `{#await}` works |
| `on:`, `let:`, `slot="..."` | ❌ | |
| `<slot>` | ❌ | ✅ in a custom element |

**Special elements**

| | | |
| --- | :-: | --- |
| `<svelte:window>`, `<svelte:document>`, `<svelte:body>`, `<svelte:head>` | ✅ | |
| `<svelte:element>` | ✅ | Its attributes count as a spread if they are dynamic |
| `<svelte:boundary>` with `failed` and `onerror` | ✅ | |
| `<svelte:boundary>` with `pending` | ❌ | No error: the snippet is never shown |
| `<svelte:options>` | ✅ | ❌ for `runes={false}`, `accessors`, `immutable` and `customRenderer` |
| `<svelte:component>`, `<svelte:self>`, `<svelte:fragment>` | ❌ | |

**Modules**

| | | |
| --- | :-: | --- |
| `svelte`: `mount`, `hydrate`, `unmount` | ✅ | ❌ for the `events` option, which is only an error in dev |
| `svelte`: `onMount`, `onDestroy`, `onAnimationFrame`, `tick`, `untrack`, `getAbortSignal`, `createRawSnippet`, and context | ✅ | |
| `svelte`: `flushSync`, `settled` | ⚠️ | What `flushSync` does inside `$effect.pre`, and `settled` is `tick` |
| `svelte`: `fork`, `hydratable` | ❌ | They need `experimental.async` in Svelte as well |
| `svelte`: `beforeUpdate`, `afterUpdate`, `createEventDispatcher` | ❌ | |
| `svelte/animate`, `svelte/attachments`, `svelte/easing`, `svelte/events`, `svelte/reactivity`, `svelte/reactivity/window`, `svelte/store`, `svelte/transition` | ✅ | |
| `svelte/action`, `svelte/elements` | ✅ | Types only, as in Svelte |
| `svelte/motion`: `Spring`, `Tween`, `prefersReducedMotion` | ✅ | |
| `svelte/motion`: `spring`, `tweened` | ❌ | |
| `svelte/compiler`, `svelte/server` | ✅ | Svelte's own |
| `svelte/legacy`, `svelte/renderer` | ❌ | |

**Tools and browsers**

| | | |
| --- | :-: | --- |
| Installing it as a package | ❌ | Not yet: it runs from a checkout |
| Vite 8 with vite-plugin-svelte 7 | ✅ | With the plugin in `vite/index.ts`, and exactly Svelte 5.63.0 |
| Older versions of Vite | ❌ | With the plugin |
| SvelteKit 3 | ✅ | A demo app, in dev and as a build |
| SvelteKit's remote `query` and `command`, service worker, shallow routing, streamed data | ❔ | |
| Libraries of Svelte components | ✅ | If they use runes and none of the syntax above that is ❌ |
| Chromium, Firefox | ✅ | |
| Safari | ✅ | Tested in Playwright's WebKit, which is its engine, and not in Safari itself |
| A strict CSP | ❔ | |
| Trusted Types | ⚠️ | Needs a `default` policy of the page's own. Not tested |

## What is left out

`scope.json` names the features svelte-lite does not support and lists every test that fails
because of one of them. Those tests still run, and are reported as unsupported instead of
failed. Everything else that passes against Svelte has to pass against svelte-lite: a test
that upstream passes and that did not run counts as a failure too. `npm run scope` shows how
many tests each feature accounts for.

- **Legacy mode.** Every component is a runes component. The compiler entry point
  (`src/compiler/index.ts`) compiles in runes mode by default and rejects anything else.
- **`experimental.async` in the browser.** No `await` in components, no `fork()`, and a
  `pending` snippet is never shown. The suite runs with `SVELTE_NO_ASYNC=true` for both
  implementations. The scheduler is synchronous: there are no batches that hold their own
  view of the state.
- **Custom renderers.**
- **The API that Svelte deprecates.** These are gone from the runtime, the entry points and
  the types:

  | Removed | Use instead |
  | --- | --- |
  | `createEventDispatcher` | Callback props (`let { onselect } = $props()`); in a custom element, `$host().dispatchEvent(...)` |
  | `beforeUpdate`, `afterUpdate` | `$effect.pre`, `$effect` |
  | The `events` option of `mount` and `hydrate` | Callback props |
  | `svelte/legacy`: `createClassComponent`, `asClassComponent` | `mount`, `hydrate`, `unmount` |
  | `svelte/legacy`: `run` | `$effect.pre` |
  | `svelte/legacy`: `handlers`, `createBubbler`, and `once`, `preventDefault`, `self`, `stopPropagation`, `stopImmediatePropagation`, `trusted`, `passive`, `nonpassive` | A function that calls the handlers, a callback prop, the same lines in the handler, `on()` of `svelte/events` with its options |
  | `spring` and `tweened` of `svelte/motion` | The `Spring` and `Tween` classes |
  | The compiler option `compatibility.componentApi: 4` | `mount` |

  An import of one of these fails when bundling. A bundler does not look into options, so
  passing `events` is an error at runtime instead, in dev builds only. A production build
  ignores the option.
- **Syntax that svelte-lite does not support.** The deprecated syntax, also where Svelte's
  compiler turns it into something svelte-lite could run, besides what needs legacy mode,
  `experimental.async` or a custom renderer:

  | Rejected | Write instead |
  | --- | --- |
  | `on:click={handler}`, also on `<svelte:window>`, `<svelte:document>`, `<svelte:body>` | `onclick={handler}` |
  | Its modifiers: `\|preventDefault`, `\|stopPropagation`, `\|stopImmediatePropagation`, `\|self`, `\|trusted` | The same in the handler: `event.preventDefault()`, `if (event.target === event.currentTarget)`, `if (event.isTrusted)` |
  | `\|capture`, `\|once`, `\|passive`, `\|nonpassive` | `onclickcapture`; `on(element, type, handler, options)` of `svelte/events` |
  | `on:click` without a handler (forwarding) | A callback prop, passed on: `<button {onclick}>` |
  | `on:done={handler}` on a component | A callback prop: `ondone={handler}` |
  | `<slot>`, `<slot name="x">`, outside a custom element | `{@render children?.()}`, `{@render x?.()}` |
  | `slot="x"`, `<svelte:fragment slot="x">` | `{#snippet x()}...{/snippet}` |
  | `let:item` | `{#snippet children(item)}...{/snippet}` |
  | `<svelte:component this={C}>` | `<C />` |
  | `<svelte:self>` | The component importing itself |
  | `<script context="module">` | `<script module>` |
  | `accessors` and `immutable` in `<svelte:options>` | Nothing: they have no effect in runes mode |
  | `export let`, `$:`, `$$props`, `$$restProps`, `runes={false}`, `attr={a, b}` (legacy mode) | `$props()`, `$derived` or `$effect`, `$props()`, a rest element in `$props()`, nothing, `attr={(a, b)}` |
  | `await` in markup or `$derived(...)`, `await` and `for await` at the top level of a component (`experimental.async`) | `{#await}`, or an `$effect` |
  | `customRenderer` in `<svelte:options>` | Nothing: svelte-lite renders to the DOM |

  `<slot>` and `$$slots` stay in a custom element, which renders its light DOM children
  through them. Svelte has since deprecated more that svelte-lite still supports: `use:`,
  `class:`, `{@const}` and `{@debug}`.

Using one of these fails with an error that says so: when compiling through svelte-lite's
compiler entry point or in an app with the Vite plugin, and otherwise when bundling or with
[the syntax check](#the-syntax-check).

### The syntax check

`src/compiler/index.ts` rejects the syntax above in every component it compiles, with where it
is and what to write instead:

```
svelte-lite does not support `on:click`, an `on:` directive (src/App.svelte:3:9): use the `onclick` attribute
```

An app that calls Svelte's compiler directly, as SvelteKit does through vite-plugin-svelte,
does not go through it. There the Vite plugin in `vite/index.ts`, which puts svelte-lite under
the app, runs the same check, in `vite dev` and in `vite build`:

```js
plugins: [svelteLite(), sveltekit()]     // in this order
```

- It checks the components of the app and of the libraries it uses, after preprocessing and
  with the compiler options of the app. A library fails when it is loaded in dev, and fails the
  build, also if the component with the problem is only next to the ones that the app uses.
- It needs `@sveltejs/vite-plugin-svelte` 7, which is for Vite 8, and exactly the version of
  Svelte that svelte-lite is for. Anything else is an error.
- In a build, a helper that the runtime lacks is an error too, and not only a warning.

The check also runs on its own, for any other setup, and exits with 1 if it finds anything:

```sh
npm run check:syntax src                 # in this repo, or
node <svelte-lite>/check/cli.ts src      # from a SvelteKit app, on its own components
```

It takes files and directories (searched for `.svelte` files, skipping `node_modules`), and
`--custom-element` for components compiled with `customElement: true` (after a `--` with
`npm run`). It works from the AST
of Svelte's own parser, and is a function too (`check(source, { parse })` of `check/index.ts`),
for another build plugin to call. Its rules are one table, `RULES` in `check/index.ts`.

`node check/cross-check.ts` holds it against Svelte's compiler over the 5,412 components in the
suite's samples that parse: the check finds something exactly where the compiler, in runes mode without
`experimental.async`, warns about deprecated syntax or fails on legacy or `await` syntax, at the
same position. Besides that it finds the deprecated syntax that the compiler does not warn
about: `on:` on a component, forwarding from one, `let:`, `slot="x"`, `<svelte:fragment>` and
`on:` on `<svelte:window>`. It takes about 0.1 ms per component.

### Behaviour that differs from Svelte

Besides leaving features out, svelte-lite gives up a number of niceties for size. Where the
suite has a test for one, that test is out of scope under the reason given in `scope.json`.
Each of these was made as a commit of its own, with the bytes it saved in the message, so
that any one of them can be reverted.

**Reactivity**

- **Teardowns read older values only up to the end of a flush.** An effect's cleanup,
  `onDestroy` and the cleanup of an action or attachment see state as it was before the
  change that caused the teardown, as in Svelte, while the flush that the change set off is
  running. A teardown that runs later, after an outro transition, sees state as it is then.
  A derived that has to be worked out again for a teardown is worked out each time it is read
  there, so that reading it twice can give two different objects.
- **Blocks update when they re-run.** When an `$effect` writes to state that an `{#if}`,
  `{#each}` or similar depends on, the DOM changes right away. In Svelte it changes at the end
  of the flush, so effects later in the same flush still see the old DOM.
- An effect that writes to state and only afterwards reads it for the first time does not run
  again because of that write. Reading and then writing re-runs it, as in Svelte.
- `$state.eager(x)` is `x`, except in a teardown, where it is the value from after the change.
  `$effect.pending()` is always `0`, and `settled()` is `tick()`.
- `flushSync` inside `$effect.pre` or an expression in the template can leave changes to the
  flush that is running already, which applies them a moment later. (Svelte warns that it will
  stop flushing there altogether, and so does svelte-lite in dev.)
- If the expression of a `bind:this` throws while the binding is reset during teardown, the
  error is swallowed.

**Events**

- **Events are not delegated.** `onclick={...}` is a listener on its own element. Handlers
  run in the browser's order, and there is one listener per element instead of one per root,
  which matters in very long lists.

**Spread attributes**

On an element with a spread (`{...attrs}`, `...rest` props), and on a `<svelte:element>` with
dynamic attributes, `class`, `style`, attachments, the values of `<select>` and `<option>` and
the names of attributes are handled as in Svelte, but for the last four points here. Inputs,
`autofocus` and custom elements get no special treatment there. Elements without a spread are
not affected by any of this.

- `autofocus` does not focus the element.
- On an `<input>`, `type` is not set before `value`: the order of the keys decides. A `value`
  or `checked` that becomes `undefined` does not reset the input: pass `''` or `false`.
  When hydrating, the `value` and `checked` attributes the server rendered stay, so a form
  reset goes back to them.
- A `defaultValue` that becomes `null` or `undefined` leaves the input without a default. In Svelte
  the default is then the text "null" or "undefined".
- `value` on an element that has no such property, like an SVG `<text>`, becomes an attribute. Svelte
  sets a property.
- `style` is assigned again when hydrating, so that the browser writes it its own way:
  `padding: 0` becomes `padding: 0px`. It means the same.
- A custom element is treated like any other element: a string is set as an attribute, also
  when the element has a property of that name.
- An event handler that becomes `undefined` leaves its listener on the element. It does nothing
  until there is a handler again, which is then called in the place among the listeners of the
  element that the first one had.
- A boolean is assigned as a property whenever its key, in whatever case, is the name of a
  property that this kind of element has of its own: `nowrap: false` on a `<td>` sets `noWrap`.
  Svelte does that for twelve names, `readonly` among them, and makes an attribute of any
  other, here `nowrap="false"`.
- On a `<select>`, the key `multiple` has to be in lower case.
- An attachment that goes away and comes back as the same function runs again. In Svelte it
  does not. And a spread only looks for attachments in an app that calls `createAttachmentKey()`
  or has an `{@attach}` on a component: a symbol that is made by hand with the same
  description is not enough.

**Actions**

- `use:action={param}` calls the action's `update` when the expression gives a different
  value, not when the parameter is mutated in place.

**Styles**

- An element whose `style` attribute sets a property by its own name and after that through a
  shorthand (`style="margin-top: 5px; margin: 2em"`), and that has a `style:` directive for that
  property without a value (`style:margin-top={null}`), starts without the property. In Svelte
  it has what the shorthand sets, until the directive has had a value.

**Forms**

- A `<form>` cannot have a control whose `name` or `id` is `firstChild` or `nextSibling`. The
  browser gives that control when the property is read from the form, and svelte-lite reads the
  two properties to find its way through a template, where Svelte calls the getters of
  `Node.prototype`. A component with such a form fails when it is created.
- The values of a `bind:group` of checkboxes are in the order of the inputs in the document.
  In Svelte they are too, except after a keyed `{#each}` has moved the inputs: there they keep
  the order from before the move, until an input is added to the group.
- A `<selectedcontent>` has to be in the markup of a component. If `{@html}` or other code puts
  one into a `<select>` with a `bind:value` or a spread, the select can go back to the option
  it had when another one is picked.

**Lists**

- Reordering a keyed `{#each}` moves more elements than Svelte does. The resulting order is
  the same. Moving the first of n items to the end moves the other n−1, where Svelte moves one.
  An element that is moved loses focus, so an input can lose it here where it keeps it in Svelte.
- The outro of an `{:else}` plays to its end if the list changes again before it is done. In
  Svelte that second change removes the `{:else}` at once.
- When an `{:else}` and items start their transitions in the same update, their `introstart`
  and `outrostart` events can come in another order.
- An item can change the list from the script of its component, while it is being created.
  Adding another item works, where Svelte fails with an error. An item that takes itself out
  is created and removed right after, and its effects run once in between. In Svelte they do
  not run, unless it is the first time that the list is rendered.
- A keyed `{#each}` that is the only child of its element does not go blank when its last
  items are removed while another one, or its `{:else}`, is still playing an outro. In Svelte
  5.63.0 it does, and stays blank when items are added again.

**Production builds**

- Errors are thrown as `https://svelte.dev/e/<number>`. The table at the top of
  `src/internal/client/errors.ts` gives the name for each number. Dev builds have the full
  messages.
- Misuse (`state_unsafe_mutation`, `effect_orphan` and the like) is only reported in dev. So is
  a bundler that dropped the import which initializes the runtime (`invalid_bundler_config`):
  a production build has nothing to initialize, and works without that import.
- There is no Trusted Types policy. A page whose CSP has `require-trusted-types-for 'script'`
  needs a `default` policy of its own.
- `hydratable()` and `fork()` fail with svelte-lite's own error instead of Svelte's. Both need
  `experimental.async` there too.

## How it works

`vendor/svelte` is a git submodule pinned to a commit of Svelte's `main` branch. Nothing in it
is edited. `vitest.config.ts` mirrors Svelte's own vitest config and runs from inside the
submodule, so that the suite sees the directory layout it expects.

`src/` mirrors the layout of Svelte's `src/`, one file per module. A module is in one of three
states:

- **svelte-lite's own**: a TypeScript implementation.
- **Borrowed**: a file that starts with `// @borrowed` and re-exports Svelte's module. This is
  how the suite stayed green while the runtime was replaced one module at a time. Nothing is
  borrowed at present. `npm run borrowed` lists what is, and which of Svelte's modules have no
  counterpart because svelte-lite does not support what they are for.
- **Reused**: the compiler and the server runtime, for good.

What differs from upstream is where imports lead, which `harness/` decides:

- `svelte` and `svelte/*` resolve through the `exports` of this repo's `package.json`. It has
  the same entry points as Svelte's.
- A module of Svelte that is still in use (borrowed, or part of the server runtime) gets
  svelte-lite's version of whatever it imports, so there is only ever one instance of a module.
- Some tests import Svelte's internals by path, such as `../../src/internal/client/proxy.js`.
  Those resolve to the file with the same path under `compat/`.
  See [compat/README.md](compat/README.md).
- Three drivers of the suite mount the component of each sample with `createClassComponent`
  of `svelte/legacy`, which svelte-lite removed. Those files, and only those, get a stand-in
  built on `mount` and `hydrate` (`harness/support/legacy.ts`, listed in `harness/removed.ts`).
  It is test support: nothing in `package.json` leads to it. Anything else that imports
  `svelte/legacy` fails.
- Loading a module of the real Svelte that is neither reused nor still borrowed is an error,
  so a test cannot pass against the wrong implementation by accident. The same goes for the
  bundles that the browser tests build with esbuild. The type tests only accept types of
  Svelte's that belong to the compiler or the server runtime.

`npm run test:upstream` turns all of this off and runs the suite against the Svelte sources in
the submodule, where every test passes. That is the evidence that a failure against svelte-lite
comes from svelte-lite and not from the harness, and its results are the baseline.

Dependencies are pinned to the versions in Svelte's lockfile, including transitive ones through
`overrides` in `package.json`. Expected output in the samples depends on them: newer releases
of jsdom's dependencies were enough to fail a dozen tests.

## Updating Svelte

```sh
npm run upstream:update
```

This moves the submodule to the tip of Svelte's `main`, then:

1. pins dependencies to the new lockfile (`npm run upstream:sync-deps`)
2. creates `compat/` shims for internals that tests newly import (`npm run compat:audit -- --scaffold`)
3. checks that `package.json` still has every entry point upstream has, minus those that
   `harness/removed.ts` lists (`npm run test:unit`)
4. runs the suite against the new Svelte to get a new baseline (`npm run test:upstream`)

If `vitest.config.js` changed upstream, a warning says so until the change is carried over to
`vitest.config.ts`. New modules upstream show up in `npm run borrowed`.

## Layout

| Path | Contents |
| --- | --- |
| `src/` | svelte-lite, in the layout of Svelte's `src/` |
| `check/` | The syntax check, its command line, its tests and its comparison with the compiler |
| `compat/` | Shims for the Svelte internals that tests import |
| `scope.json` | The features left out, and the tests that fail because of them |
| `harness/` | Import resolution, the scoreboard, the list of removed API with the stand-ins the suite's drivers get for it, and their tests |
| `tests/` | Regression tests: bugs of the runtime that Svelte's suite has no test for, in jsdom or in the headless browser. And hydration of production builds, by both bundlers. `SVELTE_IMPL=upstream npm run test:unit tests` runs them against Svelte |
| `realworld/` | Four SvelteKit sites that `npm run test:unit` builds and uses in a browser, and what svelte-lite saves on their pages, see its [README](realworld/README.md) |
| `scripts/` | Setup, test runner, type tests, and the tools for updating Svelte |
| `vendor/svelte/` | The pinned Svelte checkout (submodule) |
| `.results/` | Results of the last full run of each implementation (not committed) |
