# Next steps

A handover, written 22 December 2026 at `5b81d99`. Read `README.md` (what svelte-lite is, what
it leaves out, how the harness works) and `AGENTS.md` (the rules) first. This file only has
what they don't.

## Where things stand

The client runtime is finished and works. The compiler and the server runtime are Svelte's.
All 3,067 tests in scope pass, and a SvelteKit demo app runs on it. It can't be installed as a
package yet, and it is pinned to Svelte 5.59.1, which is no longer the current version.

Before you start:

```sh
bun run setup            # also installs the browser for the browser tests, see step 1
bun run test:upstream    # on a fresh clone: records the baseline, 7,183 pass
bun run test             # client 1,633, compiler 906, server 528
bun run test:prod        # 534 pass
```

If the client count is lower than 1,633, tests are missing even though the run says it passed.

## Steps, in the order I would do them

### 1. Make the scoreboard fail when tests don't run

`bun run test` exits 0 when a suite's setup fails. With Playwright's browser missing, all 107
tests of `runtime-browser` were skipped, the client total dropped to 1,582, and the run passed.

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
- resolves `esm-env` and `clsx` from the app
- sets `optimizeDeps.exclude: ['svelte']` before vite-plugin-svelte's `config` hook reads it, a
  `cacheDir` of its own, and `server.fs.allow` for our `src/`

To do: move it into the repo with tests, call `check()` from `check/index.ts` in a `transform`
hook, and turn `MISSING_EXPORT` from `svelte/internal/client` into an error as a second net.

Things I expect to need thought, none of them tried:

- Preprocessed components (mdsvex, SCSS): the source has to be checked after preprocessing.
- In dev, libraries from `node_modules` are pre-bundled and may never reach `transform`.
- `check/index.ts` parses with the compiler in `vendor/`. In an app it should use the app's.

The browser scenarios for the demo app are in `playground/sveltekit/e2e` (`sh e2e/run-all.sh`).
Run them in dev too: dev mode has not been tested since the deprecated API was removed.

### 3. Update to the current Svelte

Two reasons not to put this off. Svelte 5.63 got smaller itself, by dropping async code from
apps that don't use it, so our published comparison flatters us:

| Gzip | svelte-lite | Svelte 5.59.1 | Svelte 5.63.0 |
| --- | ---: | ---: | ---: |
| Static page | 1,896 | 12,037 (−84%) | 8,924 (−79%) |
| Counter | 3,004 | 12,931 (−77%) | 9,967 (−70%) |
| TodoMVC-style app | 8,237 | 18,196 (−55%) | 16,858 (−51%) |

And the runtime only fits the compiler it was written for. Svelte 5.63 has eight helpers for
compiled components that we don't have: `bind_body_focused`, `bind_document_focused`, `bind_window_focused`,
`for_await`, `proxy_selection`, `save_context`, `set_multiple`, `to_property_key`. Until this is
done, an app has to pin `svelte` to exactly `5.59.1`.

I tried the update in a throwaway worktree (`25b9f81`, 5.63.0) to see how big it is:

- Svelte passes 7,993 of its own tests there. svelte-lite passes 3,495 of the 3,871 in scope.
- The 376 failures: client 304, compiler 59, server 13. The largest groups are `runtime-runes`
  (122), `signals` (102 with its new files) and `validator` (51).
- They are a mix. Some tests need scope entries (new samples that use legacy mode or `fork`),
  some import internals we don't have, and some are behaviour to port. I did not sort them.
- `bun run upstream:update` stops halfway. `bun test` fails on five checks that are supposed to
  fail until the update is done (version, entry points, server exports, two esbuild bundles).
  Run its steps by hand.
- `web-features` has to be added to `devDependencies` for a new test file.
- `vitest.config.js` changed only in its reporter, which we don't use. Update `MIRRORED_CONFIG`.

Go through Svelte's changelog from 5.59.2 on for fixes in code we ported. One I checked: when
an update removes keyed items of which some have an out-transition and some don't, all of them
stay in the DOM. It happens in svelte-lite and in 5.59.1, and not in 5.63 (it looks like
[#19042](https://github.com/sveltejs/svelte/pull/19042)). See `pause_effects` in
`src/internal/client/dom/blocks/each.ts`.

Afterwards, update the size tables in `README.md`. `ASYNC_REDUCTIONS.md` is about 5.59.1 and
says so. It can stay as it is.

### 4. Make it installable

- `package.json` is `private`, has version `0.0.0` and no `dependencies`. The runtime needs
  `esm-env` and `clsx`, which are dev dependencies now.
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
3. **`use:` and `class:`.** Svelte deprecated both in 5.62, along with legacy mode as a whole.
   So far everything deprecated was removed, but these two are in wide use.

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
