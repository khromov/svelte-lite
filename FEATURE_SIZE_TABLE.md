<!-- Written by `npm run size:features`. Change scripts/feature-size.ts or scripts/size/table.ts instead -->

# What each feature costs in the bundle

How many bytes of JavaScript a production bundle grows by when an app starts to use a feature: with Svelte
5.63.0, and with svelte-lite at d8905a7. `npm run size:features` measures it again.

Each feature is measured with two pages that are the same except for the feature. Both are built
like `npm run size` does it (rollup with tree-shaking, `DEV` off, terser, gzip), and the table has
the difference. [FEATURES_TABLE.md](FEATURES_TABLE.md) has the two pages of each feature.

- **min** is minified, **gzip** is minified and gzipped. Both are in bytes.
- **includes** is about svelte-lite, and names the two large parts that features share, if the row
  is charged for them: the **proxy** that makes objects reactive (966 B gzip) and **derived**, the code
  behind `$derived` (796 B). An app that has them already pays that much less for the feature. In
  Svelte the page that features are added to has both.
- **The costs do not add up.** Features share code, and the first one that needs it is charged for
  all of it. `{#if}`, `{#key}`, `{#await}` and `<svelte:element>` come to 3,765 B in Svelte and
  1,896 B in svelte-lite when the rows are added up, and to 1,525 B and 968 B on one page (gzip).
- **It is the price of the first use.** A second `{#if}` on the page adds 24 B in Svelte and
  24 B in svelte-lite (gzip), for the code that the compiler writes for it.
- **A low number does not mean that a feature is small.** Its code can be in every app already, which
  is common in Svelte: `$derived` is nearly free there because the page without it has the code as
  well. The first table shows what that page weighs.
- A few bytes up or down in the gzip columns mean nothing. Gzip packs the rest of the bundle a
  little better or worse with other code next to it, so a feature can even come out below 0.

## The page that features are added to

These are the sizes of whole bundles, each page with a little more than the one before.

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip |
| --- | ---: | ---: | ---: | ---: |
| A static page: `mount` and `<h1>Hello</h1>` | 22,161 | 8,907 | 3,875 | 1,846 |
| An event handler | 22,303 | 8,961 | 4,115 | 1,955 |
| `$state` with a number, changed with `count++` and shown in a text | 24,868 | 9,941 | 6,554 | 2,988 |
| A second button, with an assignment, `count = count * 2`, and a function call in the script. **This is the page that features are added to** | 28,243 | 11,114 | 6,878 | 3,138 |
| An assignment of something that may be an object, `count = event.detail` | 28,324 | 11,138 | 9,405 | 4,138 |

The jumps at the end are the state proxy, the code that makes objects reactive. In Svelte only a
page that hardly assigns to state goes without it. The page that features are added to has it
already, so `$state` with an object is nearly free on top. In svelte-lite it comes with `$state`
with an object, or with an assignment of something that may be one as far as the compiler can tell,
which is the last row.

## The ten most expensive features of svelte-lite

Of features that come in several forms, the most expensive one.

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `{...spread}` | 9,660 | 3,845 | 6,076 | 2,395 |  |
| `bind:value` on a `<select>` | 2,832 | 1,117 | 5,069 | 2,044 | proxy |
| `$bindable` and `bind:value` on a component | 672 | 280 | 4,988 | 1,956 | proxy, derived |
| `$derived.deep` | 81 | 30 | 4,557 | 1,764 | proxy, derived |
| `{#each}` with `{:else}` | 5,185 | 1,946 | 4,325 | 1,665 | derived |
| `bind:group` with radio buttons | 1,707 | 667 | 3,978 | 1,621 | proxy |
| `transition:` with a function of your own, on top of `{#if}` | 2,665 | 1,139 | 3,525 | 1,513 |  |
| `bind:this` on a component | 423 | 191 | 3,441 | 1,360 | proxy |
| `<svelte:window bind:scrollY>`, `bind:scrollX` | 547 | 193 | 3,417 | 1,359 | proxy |
| `animate:` with a function of your own, on top of `{#each}` with a key | 3,232 | 1,313 | 3,218 | 1,347 |  |

## Runes

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `$state` with an object or array | 4 | 2 | 2,440 | 966 | proxy |
| `$state` in a class field | 64 | 42 | 2,501 | 1,000 | proxy |
| `$state.raw` | 17 | 20 | 18 | 14 |  |
| `$state.deep(...)` as an expression | 4 | 2 | 2,440 | 967 | proxy |
| `$state.snapshot` | 799 | 271 | 860 | 311 |  |
| `$state.eager` in markup | 1,047 | 432 | 2,244 | 863 | derived |
| `$state.eager` in a function | 1,040 | 427 | 74 | 33 |  |
| `$derived` | 71 | 25 | 2,137 | 796 | derived |
| `$derived.by` | 71 | 25 | 2,137 | 796 | derived |
| `$derived.deep` | 81 | 30 | 4,557 | 1,764 | proxy, derived |
| `$effect` | 350 | 84 | 614 | 232 |  |
| `$effect.pre` | 271 | 56 | 11 | 5 |  |
| `$effect.root` | 73 | 12 | 59 | 21 |  |
| `$effect.tracking` | 25 | −2 | 8 | 2 |  |
| `$effect.pending` | 1,543 | 584 | 98 | 46 |  |
| `$inspect` | 0 | 0 | 0 | 0 |  |
| `$inspect(...).with` | 0 | 0 | 0 | 0 |  |
| `$inspect.trace` | 0 | 0 | 0 | 0 |  |

## Components and props

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| A second component | 103 | 31 | 99 | 37 |  |
| `$props` | 16 | 4 | 16 | 1 |  |
| `$props` with a fallback that is a constant | 141 | 62 | 141 | 59 |  |
| `$props` with a fallback that is an object or a call | 156 | 62 | 2,209 | 847 | derived |
| `$props` with a rest element, `...rest` | 428 | 142 | 432 | 180 |  |
| A function that a component exports | 45 | 29 | 20 | 18 |  |
| A prop that the component itself assigns to | 315 | 116 | 2,339 | 898 | derived |
| `$bindable` and `bind:value` on a component | 672 | 280 | 4,988 | 1,956 | proxy, derived |
| `$props.id` | 71 | 29 | 72 | 43 |  |
| `{...props}` on a component | 874 | 237 | 858 | 274 |  |
| A component that is state, `<C />` | 2,213 | 780 | 840 | 349 |  |
| `--css-prop` on a component | 336 | 153 | 276 | 127 |  |

## Blocks and tags

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `{#if}` | 2,376 | 831 | 990 | 395 |  |
| `{#if}` with `{:else if}` and `{:else}` | 2,454 | 864 | 1,068 | 424 |  |
| `{#each}` | 5,159 | 1,935 | 4,131 | 1,572 | derived |
| `{#each}` with an index | 5,171 | 1,945 | 4,143 | 1,585 | derived |
| `{#each}` with a key | 5,134 | 1,923 | 4,110 | 1,568 | derived |
| `{#each}` with `{:else}` | 5,185 | 1,946 | 4,325 | 1,665 | derived |
| `{#key}` | 2,302 | 802 | 915 | 367 |  |
| `{#await}` with `{:then}` and `{:catch}` | 3,233 | 1,171 | 1,575 | 604 |  |
| `{#snippet}` and `{@render}` in the same component | 123 | 61 | 141 | 50 |  |
| `{@render children?.()}` in a component | 2,289 | 811 | 914 | 373 |  |
| `{@html}` | 617 | 254 | 592 | 231 |  |
| `{const ...}` | 38 | 28 | 48 | 22 |  |
| `{let ...}` with `$state` | 28 | 4 | 41 | 10 |  |
| `{@const}` | 73 | 30 | 2,137 | 795 | derived |
| `{@debug}` | 853 | 277 | 925 | 337 |  |

## Elements and attributes

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| A text that changes, `{count}` | 59 | 28 | 67 | 27 |  |
| A text with a function call in it, `{f()}` | 15 | 6 | 2,176 | 831 | derived |
| An attribute that changes, `title={...}` | 915 | 383 | 716 | 313 |  |
| A property that changes, `disabled={...}` | 42 | 12 | 43 | 30 |  |
| `{...spread}` | 9,660 | 3,845 | 6,076 | 2,395 |  |
| A property or attribute of a custom element, `<my-tag title={...}>` | 1,174 | 463 | 1,010 | 368 |  |
| `class="a {...}"`, which is always a string | 216 | 88 | 217 | 97 |  |
| `class={...}`, which can be an object or array | 901 | 372 | 720 | 303 |  |
| `class:` | 695 | 310 | 627 | 308 |  |
| `style={...}` | 209 | 81 | 190 | 89 |  |
| `style:` | 760 | 331 | 683 | 308 |  |
| `value={...}` on an `<input>` | 346 | 147 | 161 | 70 |  |
| `checked={...}` on an `<input>` | 317 | 137 | 132 | 58 |  |
| `value={...}` on a `<textarea>` | 346 | 147 | 161 | 70 |  |
| `value={...}` on a `<select>` | 1,539 | 620 | 1,190 | 486 |  |
| `defaultValue={...}` on an `<input>` | 44 | 14 | 45 | 28 |  |
| `defaultChecked={...}` on an `<input>` | 48 | 19 | 49 | 33 |  |
| `defaultValue={...}` on a `<select>` | 1,791 | 689 | 1,749 | 681 |  |
| `<button>` with `<selectedcontent>` in a `<select>` (customizable select) | 2,446 | 948 | 1,525 | 599 |  |
| Elements in an `<option>` (customizable select) | 1,792 | 684 | 439 | 156 |  |
| `autofocus` | 117 | 35 | 133 | 46 |  |
| SVG in the markup around it | 16 | 14 | 16 | 12 |  |
| SVG in a block inside the `<svg>` | 168 | 98 | 176 | 77 |  |
| MathML in a block inside the `<math>` | 157 | 87 | 165 | 71 |  |
| `xlink:href={...}` | 128 | 76 | 136 | 78 |  |
| `use:` | 121 | 50 | 674 | 256 |  |
| `use:` with a parameter | 948 | 331 | 844 | 338 |  |
| `{@attach}` | 186 | 63 | 719 | 272 |  |
| Scoped CSS in a file of its own. Only its class names in the JavaScript count here | 22 | 14 | 22 | 15 |  |
| Scoped CSS in the bundle, `css: 'injected'` | 410 | 171 | 875 | 365 |  |

## Events

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| Another `onclick={...}` | 49 | 16 | 57 | 17 |  |
| An event that Svelte does not delegate, `onscroll={...}` | 575 | 190 | 299 | 110 |  |
| The capture phase, `onclickcapture={...}` | 577 | 186 | 301 | 108 |  |
| `on` of `svelte/events` | 278 | 86 | 30 | 11 |  |

## Bindings

Where a row names several, the first one is measured. The others differ from it by about the length of their names. The rows with a proxy do not need it if the variable is `$state.raw` instead of `$state`, which makes them about 1,000 B smaller with svelte-lite (gzip). Two rows show that.

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `bind:value` on an `<input>` | 1,583 | 597 | 1,198 | 518 |  |
| `bind:value` on a number `<input>` | 1,582 | 592 | 1,197 | 511 |  |
| `bind:value` on a `<textarea>` | 1,583 | 598 | 1,198 | 521 |  |
| `bind:value` on a `<select>` | 2,832 | 1,117 | 5,069 | 2,044 | proxy |
| `bind:value` on a `<select multiple>` | 2,838 | 1,116 | 5,075 | 2,043 | proxy |
| A function binding, on top of `bind:value` | 10 | 7 | 2,441 | 971 | proxy |
| `bind:checked` | 821 | 332 | 711 | 312 |  |
| `bind:indeterminate` | 333 | 124 | 340 | 135 |  |
| `bind:group` with checkboxes | 1,713 | 666 | 3,983 | 1,620 | proxy |
| `bind:group` with radio buttons | 1,707 | 667 | 3,978 | 1,621 | proxy |
| `bind:files` | 832 | 328 | 666 | 292 |  |
| `bind:open` on `<details>` | 324 | 118 | 331 | 130 |  |
| `bind:this` on an element | 428 | 169 | 1,044 | 411 |  |
| `bind:this` on a component | 423 | 191 | 3,441 | 1,360 | proxy |
| `bind:this` on a component, with `$state.raw` | 420 | 189 | 1,024 | 393 |  |
| `bind:focused` on an element | 391 | 154 | 400 | 154 |  |
| `bind:innerHTML`, `bind:innerText`, `bind:textContent` | 234 | 93 | 245 | 98 |  |
| `bind:clientWidth`, `bind:clientHeight`, `bind:offsetWidth`, `bind:offsetHeight` | 606 | 221 | 1,001 | 406 |  |
| `bind:contentRect`, `bind:contentBoxSize`, `bind:borderBoxSize`, `bind:devicePixelContentBoxSize` | 624 | 228 | 469 | 197 |  |
| `bind:naturalWidth`, `bind:naturalHeight` on `<img>` | 276 | 99 | 284 | 108 |  |
| `bind:currentTime` on `<video>` | 466 | 152 | 473 | 188 |  |
| `bind:paused` on `<video>` | 422 | 176 | 933 | 373 |  |
| `bind:volume` on `<video>` | 405 | 167 | 413 | 175 |  |
| `bind:muted` on `<video>` | 387 | 164 | 395 | 164 |  |
| `bind:playbackRate` on `<video>` | 413 | 162 | 934 | 361 |  |
| `bind:buffered` on `<video>` | 517 | 215 | 526 | 222 |  |
| `bind:played` on `<video>` | 375 | 147 | 384 | 146 |  |
| `bind:seekable` on `<video>` | 381 | 152 | 390 | 152 |  |
| `bind:seeking` on `<video>` | 282 | 115 | 291 | 116 |  |
| `bind:ended` on `<video>` | 282 | 116 | 291 | 117 |  |
| `bind:readyState` on `<video>` | 352 | 154 | 361 | 151 |  |
| `bind:duration` on `<video>` | 282 | 98 | 290 | 107 |  |
| `bind:videoWidth`, `bind:videoHeight` on `<video>` | 276 | 98 | 284 | 109 |  |
| `<svelte:window bind:innerWidth>`, `bind:innerHeight`, `bind:outerWidth`, `bind:outerHeight` | 353 | 132 | 2,717 | 1,075 | proxy |
| `<svelte:window bind:innerWidth>`, with `$state.raw` | 350 | 132 | 278 | 105 |  |
| `<svelte:window bind:scrollY>`, `bind:scrollX` | 547 | 193 | 3,417 | 1,359 | proxy |
| `<svelte:window bind:online>` | 263 | 108 | 2,708 | 1,082 | proxy |
| `<svelte:window bind:devicePixelRatio>` | 266 | 96 | 2,710 | 1,077 | proxy |
| `<svelte:window bind:focused>` | 852 | 320 | 3,215 | 1,287 | proxy |
| `<svelte:document bind:focused>` | 796 | 294 | 3,159 | 1,260 | proxy |
| `<svelte:body bind:focused>` | 1,033 | 376 | 3,373 | 1,343 | proxy |
| `<svelte:document bind:activeElement>` | 412 | 143 | 2,776 | 1,104 | proxy |
| `<svelte:document bind:visibilityState>`, `bind:fullscreenElement`, `bind:pointerLockElement` | 295 | 108 | 2,740 | 1,084 | proxy |

## Transitions and animations

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `transition:` with a function of your own, on top of `{#if}` | 2,665 | 1,139 | 3,525 | 1,513 |  |
| `in:` alone, on top of `{#if}` | 2,408 | 1,041 | 3,274 | 1,420 |  |
| `out:` alone, on top of `{#if}` | 2,401 | 1,038 | 3,267 | 1,417 |  |
| `transition:own\|global`, on top of `{#if}` | 2,665 | 1,139 | 3,525 | 1,513 |  |
| `animate:` with a function of your own, on top of `{#each}` with a key | 3,232 | 1,313 | 3,218 | 1,347 |  |
| `fade` of `svelte/transition`, on top of `transition:` | 158 | 60 | 158 | 59 |  |
| `fly` of `svelte/transition`, on top of `transition:` | 497 | 256 | 497 | 253 |  |
| `slide` of `svelte/transition`, on top of `transition:` | 836 | 341 | 836 | 340 |  |
| `scale` of `svelte/transition`, on top of `transition:` | 328 | 156 | 328 | 152 |  |
| `blur` of `svelte/transition`, on top of `transition:` | 447 | 244 | 447 | 235 |  |
| `draw` of `svelte/transition`, on top of `transition:` | 402 | 201 | 402 | 189 |  |
| `crossfade` of `svelte/transition`, on top of `in:` and `out:` | 898 | 402 | 896 | 406 |  |
| `flip` of `svelte/animate`, on top of `animate:` | 778 | 329 | 776 | 322 |  |
| `linear` of `svelte/easing`, the smallest | 0 | 0 | 0 | 0 |  |
| `cubicOut` of `svelte/easing` | 41 | 18 | 41 | 15 |  |
| `bounceInOut` of `svelte/easing`, the largest | 193 | 145 | 193 | 136 |  |

## Special elements

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `<svelte:window onkeydown>` | 561 | 170 | 277 | 101 |  |
| `<svelte:document onvisibilitychange>` | 585 | 194 | 309 | 117 |  |
| `<svelte:body onmouseenter>` | 584 | 191 | 308 | 114 |  |
| `<svelte:head>` | 410 | 158 | 403 | 151 |  |
| `<svelte:head>` with a `<title>` that changes | 413 | 131 | 838 | 311 |  |
| `<svelte:element>` | 2,787 | 961 | 1,305 | 530 |  |
| An attribute that changes, on top of `<svelte:element>`. It counts as a spread | 9,588 | 3,809 | 5,993 | 2,362 |  |
| `<svelte:boundary>` with `failed` | 856 | 255 | 1,651 | 646 |  |
| `<svelte:boundary>` with `onerror` | 815 | 231 | 1,608 | 619 |  |

## Functions of `svelte`

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `hydrate` in place of `mount` | 1,841 | 700 | 1,472 | 556 |  |
| `unmount` | 71 | 20 | 88 | 45 |  |
| `onMount` | 519 | 137 | 754 | 277 |  |
| `onDestroy` | 574 | 159 | 822 | 302 |  |
| `onAnimationFrame` | 551 | 132 | 803 | 282 |  |
| `tick` | 214 | 89 | 175 | 67 |  |
| `settled` | 4 | 0 | 201 | 76 |  |
| `flushSync` | 188 | 82 | 145 | 55 |  |
| `untrack`, in an `$effect` | 13 | 4 | 54 | 16 |  |
| `getAbortSignal`, in an `$effect` | 1,734 | 633 | 319 | 185 |  |
| `setContext`, `getContext` | 258 | 78 | 186 | 72 |  |
| `hasContext` | 211 | 74 | 144 | 68 |  |
| `getAllContexts` | 202 | 67 | 135 | 62 |  |
| `createContext` | 520 | 157 | 381 | 140 |  |
| `createRawSnippet`, on top of `{@render}` | 157 | 77 | 176 | 82 |  |

## `svelte/store`

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `writable` | 503 | 199 | 516 | 225 |  |
| `readable` | 500 | 203 | 513 | 224 |  |
| `derived`, on top of `writable` | 598 | 264 | 645 | 286 |  |
| `readonly`, on top of `writable` | 42 | 19 | 42 | 18 |  |
| `get`, on top of `writable` | 172 | 51 | 215 | 69 |  |
| `$store`, on top of `writable` | 903 | 323 | 876 | 312 |  |
| `toStore` | 783 | 292 | 779 | 323 |  |
| `fromStore`, on top of `writable` | 660 | 250 | 723 | 270 |  |

## `svelte/reactivity`, `svelte/reactivity/window` and `svelte/motion`

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `SvelteMap` | 1,394 | 446 | 1,361 | 497 |  |
| `SvelteSet` | 1,246 | 453 | 1,268 | 501 |  |
| `SvelteDate` | 676 | 253 | 2,737 | 1,025 | derived |
| `SvelteURL` | 3,080 | 810 | 2,899 | 821 |  |
| `SvelteURLSearchParams` | 1,182 | 339 | 1,160 | 392 |  |
| `MediaQuery` | 1,046 | 412 | 722 | 333 |  |
| `createSubscriber` | 271 | 112 | 298 | 122 |  |
| `innerWidth` of `svelte/reactivity/window` | 764 | 261 | 508 | 210 |  |
| All ten values of `svelte/reactivity/window` | 1,814 | 524 | 1,551 | 457 |  |
| `Spring` | 2,473 | 960 | 2,472 | 976 |  |
| `Tween` | 1,829 | 708 | 1,825 | 753 |  |
| `prefersReducedMotion` | 1,048 | 417 | 724 | 330 |  |

## Attachments and `svelte/attachments`

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `createAttachmentKey`, on top of a spread | 39 | 15 | 37 | 20 |  |
| `{@attach}` on a component that spreads its props | 58 | 28 | 57 | 23 |  |
| `fromAction`, on top of `{@attach}` | 238 | 116 | 330 | 145 |  |

## Compiler options and custom elements

The pages with `customElement` start with `<svelte:options customElement="my-app" />`. They are imported instead of mounted.

| | Svelte, min | Svelte, gzip | svelte-lite, min | svelte-lite, gzip | includes |
| --- | ---: | ---: | ---: | ---: | --- |
| `discloseVersion`, which is on unless it is turned off | 78 | 30 | 78 | 40 |  |
| `fragments: 'tree'` | 702 | 242 | 882 | 324 |  |
| `customElement`, in place of `mount` | 6,356 | 2,295 | 3,250 | 1,180 |  |
| A prop, on top of `customElement` | 369 | 145 | 2,518 | 995 | derived |
| `<slot>`, on top of `customElement` | 193 | 80 | 193 | 82 |  |
| `$$slots`, on top of `<slot>` in a custom element | 80 | 21 | 74 | 23 |  |
| `$host`, on top of `customElement` | −5 | −3 | −5 | −3 |  |

## `experimental.async`

The first row is what the option costs an app that does not use it any further. The others are on top of that.

svelte-lite [does not support](README.md#what-is-left-out) any of these.

| | Svelte, min | Svelte, gzip |
| --- | ---: | ---: |
| The option itself | 7,098 | 2,426 |
| `await` in a text or an attribute | 27 | 11 |
| `await` in the expression of a block, on top of `{#if}` | 2,309 | 867 |
| `$derived(await ...)` | 1,920 | 687 |
| `await` at the top level of a component | 1,521 | 540 |
| `<svelte:boundary>` with `pending` | 1,069 | 306 |
| `fork` | 1,083 | 378 |
| `hydratable`, on top of `await` and `hydrate` | 258 | 87 |
| `for await` at the top level of a component | 2,113 | 753 |

## Legacy mode and deprecated syntax

The first row is what legacy mode costs a page that does nothing else with it. The others are on top of that. Where a page has `on:click`, its first two buttons use that as well, because Svelte does not allow both kinds in one component.

svelte-lite [does not support](README.md#what-is-left-out) any of these.

| | Svelte, min | Svelte, gzip |
| --- | ---: | ---: |
| Legacy mode itself | 1,873 | 674 |
| `$:` | 347 | 162 |
| `export let` | 709 | 301 |
| `bind:value` on a component, on top of `export let` | 34 | 15 |
| `$$props` | 1,133 | 397 |
| `$$restProps` | 1,171 | 413 |
| `on:click`, in place of `onclick` | 402 | 117 |
| `on:click\|preventDefault`, on top of `on:click` | 68 | 36 |
| `on:click` without a handler (forwarding), on top of `on:click` | 172 | 70 |
| `createEventDispatcher` and `on:done` on a component | 441 | 180 |
| `<slot>` | 317 | 144 |
| `<slot name="...">` | 453 | 207 |
| `<svelte:fragment slot="...">`, on top of `<slot name="...">` | −9 | −11 |
| `$$slots`, on top of `<slot>` | 64 | 3 |
| `let:`, on top of `<slot>` | 104 | 31 |
| `<svelte:component>` | 2,230 | 767 |
| `<svelte:self>`, on top of `{#if}` | 45 | 10 |
| `accessors`, on top of `export let` | 229 | 86 |
| `beforeUpdate` | 243 | 82 |
| `afterUpdate` | 243 | 82 |

## `svelte/legacy` and other deprecated API

In runes mode, on the same page as everything before legacy mode. Where a row names several, the first one is measured.

svelte-lite [does not support](README.md#what-is-left-out) any of these.

| | Svelte, min | Svelte, gzip |
| --- | ---: | ---: |
| `createClassComponent`, in place of `mount` | 3,255 | 1,235 |
| `asClassComponent`, in place of `mount` | 3,323 | 1,271 |
| `run` | 407 | 103 |
| `handlers` | 356 | 120 |
| `createBubbler` | 358 | 123 |
| `preventDefault`, `stopPropagation`, `stopImmediatePropagation`, `once`, `self`, `trusted` | 179 | 74 |
| `passive`, `nonpassive`, on top of `use:` | 699 | 179 |
| `spring` of `svelte/motion` | 2,066 | 896 |
| `tweened` of `svelte/motion` | 2,060 | 806 |
| `compatibility.componentApi: 4` | 3,510 | 1,340 |

## Not measured

- Custom renderers (`svelte/renderer`): they replace the DOM that every page here renders to.
- What only exists in dev, such as HMR, and what only runs on the server.
- The options of `mount`, `hydrate` and `unmount`, and syntax that does not reach the bundle, such
  as `<script module>`.
- `svelte/action` and `svelte/elements`, which are only types.
