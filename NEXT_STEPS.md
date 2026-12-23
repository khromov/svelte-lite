# Next steps

A handover, written 22 December 2026 and updated the day after, for the move to Svelte 5.63.0. Read `README.md` (what svelte-lite is, what
it leaves out, how the harness works) and `AGENTS.md` (the rules) first. This file only has
what they don't.

## Where things stand

The client runtime is finished and works. The compiler and the server runtime are Svelte's.
All 3,724 tests in scope pass, and a SvelteKit demo app runs on it, in dev and as a production
build. It can't be installed as a package yet. It is pinned to the release of Svelte 5.63.0, and
an app has to pin `svelte` to exactly that version: the runtime only fits the compiler it was
written for.

Before you start:

```sh
bun run setup            # also installs the browser for the browser tests, see step 1
bun run test:upstream    # on a fresh clone: records the baseline, 7,988 pass
bun run test             # client 2,030, compiler 1,099, server 595
bun run test:prod        # 612 pass
```

If the client count is lower than 2,030, tests are missing even though the run says it passed.

## Steps, in the order I would do them

### 1. Make the scoreboard fail when tests don't run

`bun run test` exits 0 when a suite's setup fails. With Playwright's browser missing, all
tests of `runtime-browser` are skipped, the client total drops, and the run passes. That happened
again right before the move to 5.63.0, whose Playwright needs another build of Chromium.

`onTestRunEnd` in `harness/reporter.ts` counts a test that upstream passes as failing if it is
absent from the run. It should do the same if it is there but `skipped`, unless it is out of
scope. To check the fix: `PLAYWRIGHT_BROWSERS_PATH=/nonexistent bun run test` passes today, and
should fail.

### 2. Bring the Vite plugin into the repo, and have it run the syntax check

Under SvelteKit the app calls Svelte's compiler directly, so nothing rejects unsupported syntax:

- `on:x|preventDefault` and other removed helpers get a bundler warning, then throw in the browser.
- `let:` passes `undefined`, and `on:` on a component is never called. Neither says anything.
- `on:click`, `<slot>` and `<svelte:component>` happen to work.

The plugin that puts svelte-lite under an app is `playground/sveltekit/vite-plugin-svelte-lite.ts`.
**`playground/` is not in git**, so it only exists on the owner's machine. If you don't have it,
it does this, for the client environment only:

- resolves `svelte` and `svelte/*` to the `browser` (or `default`) entry in our `package.json`
- fails on `svelte/internal/flags/{legacy,async,custom-renderer}`, naming the importer
- fails if a file from `node_modules/svelte` is loaded, which would be a second runtime
- resolves `esm-env` from the app (and `clsx`, which the runtime no longer uses)
- sets `optimizeDeps.exclude: ['svelte']` before vite-plugin-svelte's `config` hook reads it, a
  `cacheDir` of its own, and `server.fs.allow` for our `src/`

To do: move it into the repo with tests, call `check()` from `check/index.ts` in a `transform`
hook, and turn `MISSING_EXPORT` from `svelte/internal/client` into an error as a second net.

Things I expect to need thought, none of them tried:

- Preprocessed components (mdsvex, SCSS): the source has to be checked after preprocessing.
- In dev, libraries from `node_modules` are pre-bundled and may never reach `transform`.
- `check/index.ts` parses with the compiler in `vendor/`. In an app it should use the app's.

The browser scenarios for the demo app are in `playground/sveltekit/e2e` (`sh e2e/run-all.sh`).
They pass on 5.63.0 in dev and as a build, apart from the differences that README.md lists. The
app itself still has `"svelte": "5.59.1"` in its `package.json`, which has to become `5.63.0`.

### 3. Keep up with Svelte

5.63.0 is done. For the next update, what `bun run upstream:update` does not tell you:

- It moves to the tip of Svelte's `main`, which is ahead of the last release. Check out the tag
  of a release instead (`git -C vendor/svelte fetch --depth 1 origin tag svelte@<version>`), so
  that the pinned version is one that an app can install.
- It stops halfway: `bun test` fails until `src/version.ts`, the entry points in `package.json` and
  what the server runtime imports from `src/internal/shared` are updated. Run its steps by hand.
- The errors and warnings in `src/internal/shared` take an object with the values of the message,
  because Svelte's server runtime calls them. Those in `src/internal/client` take the values.
- Go through the commits that touched the client runtime, also the ones no failing test points
  to. Two of 5.63's were security fixes with nothing but "Merge commit from fork" as a title.
- `bun check/cross-check.ts` shows syntax that Svelte deprecated since, and gaps in the check.

`bind:value` on a `<select>` costs 1.1 kB more than it did: the compiler now emits a call of
`proxy_selection` for each, for the case that it is `multiple`, and that needs the state proxy.
`ASYNC_REDUCTIONS.md` is about 5.59.1 and says so. It can stay as it is.

### 4. Make it installable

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

### 5. Finish the docs

- A README section on SvelteKit: the plugin, `compilerOptions.runes: true`, the pinned version.
- Events: handlers run before native listeners added further up, and `stopPropagation` stops
  those too, unlike in Svelte. Click-outside helpers are where people will notice.
- Lists: a focused input loses focus when its row is moved.
- Spread `autofocus`: only elements created after the first render are affected. The browser
  handles it for server-rendered ones.

## Decisions for the owner

Don't settle these yourself.

1. **`onchange` next to `bind:checked`.** The handler sees the old value, where Svelte's sees
   the new one. Passing `true` as the third argument of `addEventListener` in
   `listen_to_event_and_reset_event` (`bindings/shared.ts`) fixes it. I tried it: 1 byte, the
   whole suite passes, and `event-attribute-after-binding` is back in scope. I'd take it.
2. **Event delegation.** Matching Svelte's event order fully means bringing it back, at 500 to
   700 bytes in every app. `a4f3f17` removed it.
3. **`use:`, `class:`, `{@const}` and `{@debug}`.** Svelte deprecated them in 5.62 and 5.63, along
   with legacy mode as a whole. So far everything deprecated was removed, but these are in wide
   use, so they still work and the syntax check says nothing about them. `check/cross-check.ts`
   lists them in `STILL_SUPPORTED`.

## Not tested

Browsers other than Chromium, pages with a strict CSP or Trusted Types, SvelteKit's remote
`query()` and `command()`, its service worker, shallow routing and streamed data.

## Practical notes

- Work has gone straight to `main` so far, at the owner's request. There are no pull requests.
  Ask whether that still holds.
- `scope.json` is the owner's call (see `AGENTS.md`). Propose entries, with the reason.
- Only on the owner's machine: `playground/`, the size study in `../svelte/LOC_REPORT.md`, and
  three unmerged branches that can be ignored. `lite/scheduler-strip-down` is the scheduler we
  didn't pick, `lite/each` is outdated, and `lite/transitions-flag-branches` saves 20 bytes but
  changes an edge case.
