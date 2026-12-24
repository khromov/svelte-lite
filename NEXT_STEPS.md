# Next steps

A handover, written 22 December 2026 and updated the day after, for the move to Svelte 5.63.0. Read `README.md` (what svelte-lite is, what
it leaves out, how the harness works) and `AGENTS.md` (the rules) first. This file only has
what they don't.

## Where things stand

The client runtime is finished and works. The compiler and the server runtime are Svelte's.
`vite/index.ts` puts it under an app, and rejects syntax that it does not support.
All 3,731 tests in scope pass, and a SvelteKit demo app runs on it, in dev and as a production
build. It can't be installed as a package yet. It is pinned to the release of Svelte 5.63.0, and
an app has to pin `svelte` to exactly that version: the runtime only fits the compiler it was
written for.

Before you start:

```sh
npm run setup            # also installs the browser for the browser tests
npm run test:upstream    # on a fresh clone: records the baseline, 7,988 pass
npm run test             # client 2,037, compiler 1,099, server 595
npm run test:prod        # 622 pass
npm run test:prod -- --rolldown   # 621 pass, as Vite 8 builds them
```

A run fails if tests are missing from it, for example because the browser isn't installed.

## Steps, in the order I would do them

### 1. Keep up with Svelte

5.63.0 is done. For the next update, what `npm run upstream:update` does not tell you:

- It moves to the tip of Svelte's `main`, which is ahead of the last release. Check out the tag
  of a release instead (`git -C vendor/svelte fetch --depth 1 origin tag svelte@<version>`), so
  that the pinned version is one that an app can install.
- It stops halfway: `npm run test:unit` fails until `src/version.ts`, the entry points in `package.json` and
  what the server runtime imports from `src/internal/shared` are updated. Run its steps by hand.
- `vite/app/package.json` has to get the same version of Svelte (a test says so), as do the sites in
  `realworld/` (they do not build otherwise), and
  `vite/syntax.ts` relies on what vite-plugin-svelte 7 exposes of itself: `api` and plugin names.
- The errors and warnings in `src/internal/shared` take an object with the values of the message,
  because Svelte's server runtime calls them. Those in `src/internal/client` take the values.
- Go through the commits that touched the client runtime, also the ones no failing test points
  to. Two of 5.63's were security fixes with nothing but "Merge commit from fork" as a title.
- `node check/cross-check.ts` shows syntax that Svelte deprecated since, and gaps in the check.

`bind:value` on a `<select>` costs 1.1 kB more than it did: the compiler now emits a call of
`proxy_selection` for each, for the case that it is `multiple`, and that needs the state proxy.
`ASYNC_REDUCTIONS.md` is about 5.59.1 and says so. It can stay as it is.

### 2. Make it installable

- `package.json` is `private`, has version `0.0.0` and no `dependencies`. The runtime needs
  `esm-env`, which is a dev dependency now.
- Eight files import from `vendor/`: `src/compiler/index.ts`, `check/cross-check.ts`, and the
  server entries (`src/index-server.ts`, `src/server`, `src/internal/server`, and the
  `index-server.ts` of `reactivity`, `renderer` and `store`). A package that only replaces the
  client doesn't need them. It needs `svelte` as an exact peer dependency.
- Everything is TypeScript. Vite can compile the runtime, but Node loads the plugin and the
  command-line check, and it doesn't strip types inside `node_modules`. Those need a build.
- If the runtime is built too, measure the result. The small sizes depend on module-level flags
  and `/* @__PURE__ */` comments that a build step can destroy.

### 3. Finish the docs

- A README section on SvelteKit: the plugin, `compilerOptions.runes: true`, the pinned version.
- Events: handlers run before native listeners added further up, and `stopPropagation` stops
  those too, unlike in Svelte. Click-outside helpers are where people will notice.
- Spread `autofocus`: only elements created after the first render are affected. The browser
  handles it for server-rendered ones.

### 4. Sizes on Vite 8

`npm run size` shows what Vite 8 ships next to what rollup and terser make of the same app, and
the flags fold on both. What is left between the two:

- rolldown does not look at the arguments that a function is called with. `template_effect`
  can take expressions to memoize, and `set` a flag to make a proxy, so a counter carries the
  deriveds and the proxy on Vite 8, 1.8 kB that rollup drops. The exploration found no shape
  of the source that changes that. An idea that nobody tried: the Vite plugin sees the
  compiled components, and could tell whether any of them passes those arguments.
- A flag only folds inside one chunk. An app with lazy routes, as every SvelteKit app is, has
  the runtime in a chunk of its own, and a route that brings the first transition is in
  another, so there the flag stays a variable. The plugin could fold the flags once it knows
  which setters ended up in the build, or put the runtime in one chunk. The exploration
  measured an app of two lazy routes, before the other changes of that day: 12.7 kB with the
  flags in `flags.ts`, 11.9 kB with the plugin folding them, 10.9 kB with the runtime in one
  chunk, which then loads with the first route.
- A read of a property of a built-in that nothing uses stays as a statement (`Array.from;`).
  That is 22 B in a static page, 6 B in a counter and nothing in an app of some size.

## Decisions for the owner

Don't settle these yourself.

- **Event delegation.** Matching Svelte's event order fully means bringing it back, at 500 to
  700 bytes in every app. `a4f3f17` removed it.

Settled for now, on 23 December 2026: `use:`, `class:`, `{@const}` and `{@debug}` stay. Svelte
deprecated them in 5.62 and 5.63, along with legacy mode as a whole, and so far everything
deprecated was removed, but these are in wide use. They work, and the syntax check says nothing
about them. `check/cross-check.ts` lists them in `STILL_SUPPORTED`.

## Not tested

A library whose components need preprocessing, in dev. The optimizer hands them to the syntax
check as they are published. What does not parse is skipped there, and a build does check it.

Safari itself (only Playwright's WebKit), pages with a strict CSP or Trusted Types, SvelteKit's remote
`query()` and `command()`, its service worker, shallow routing and streamed data.

## Practical notes

- Work went straight to `main` at first, at the owner's request. Since then some of it has come
  as pull requests, the size work of 24 December 2026 among them. Ask which it is to be.
- `scope.json` is the owner's call (see `AGENTS.md`). Propose entries, with the reason.
- The browser scenarios for the SvelteKit demo app are in `playground/sveltekit/e2e`
  (`sh e2e/run-all.sh`), and compare it with Svelte in dev and as a build. They pass on 5.63.0 in
  all three engines (`TEST_BROWSER`), apart from the differences that README.md lists. CI cannot
  run them, as `playground/` is not in git.
- Playwright 1.62.1's build of Firefox hangs when it starts on macOS 27. It works on Linux, and so
  in CI. On a Mac, `TEST_BROWSER_PATH` can name the executable of a newer build.
- Only on the owner's machine: `playground/`, the size study in `../svelte/LOC_REPORT.md`, and
  three unmerged branches that can be ignored. `lite/scheduler-strip-down` is the scheduler we
  didn't pick, `lite/each` is outdated, and `lite/transitions-flag-branches` saves 20 bytes but
  changes an edge case.
