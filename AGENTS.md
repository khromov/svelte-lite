# AGENTS.md

This file provides guidance to coding agents working with code in this repository.

svelte-lite is a lean client runtime for Svelte 5 in TypeScript, measured against Svelte's own
test suite. README.md explains the harness, what is left out and where behaviour differs from
Svelte. NEXT_STEPS.md is the handover: what to do next, what is untested, and the decisions that
are the owner's to make.

## Commands

```sh
npm run setup            # fresh clone: submodule, dependencies, headless Chromium
npm run test:upstream    # fresh clone: records the baseline that test, test:prod and scope read

npm run test                                   # the whole Svelte suite against svelte-lite
npm run test runtime-runes                     # one suite
FILTER=each-updates npm run test runtime-runes # one sample, with full errors
FILTER=/each/ npm run test                     # every sample matching a pattern
TEST_BROWSER=webkit npm run test runtime-browser # the browser suite in another engine, or firefox

npm run test:unit                              # unit tests of harness/, check/ and vite/, tests/, and realworld/
npm run test:unit harness -- -t 'svelte/legacy' # some of them, by name
SITE=shop npm run test:unit realworld          # one of the SvelteKit sites, as a build in Chromium
npm run check                                  # tsc
npm run test:types                             # Svelte's type tests

npm run test:prod                              # samples as tree-shaken production bundles
npm run test:prod -- --rolldown                # the same, built as Vite 8 builds them
npm run test:prod each-updates -- --minify     # one sample, through terser as well
npm run size                                   # headline apps, by both bundlers, compared with Svelte
npm run size counter each-keyed                # the ones named (-- --all for about 140)
```

Options of a script go after a `--`, or npm takes them for its own.

`SVELTE_IMPL=upstream` in front of `test`, `test:prod`, `test:types` or `size` runs the same
thing against Svelte itself. Use it to tell whether a failure is svelte-lite's.

## Ground rules

- Never edit anything under `vendor/`. It is a pinned checkout of Svelte, used as the test
  suite, as the compiler and server runtime, and as the reference to read.
- Never edit `scope.json` to make a failure go away, by hand or with `npm run scope record`.
  A test goes out of scope only when it fails because of a feature svelte-lite deliberately
  leaves out. Say which test and which feature, and let the person running the session decide.
- When what is supported changes, change the tables under "What is supported" in README.md too.
  A row only says ✅ if a test or a run in a browser shows it.
- Only the client runtime is svelte-lite's own. Do not reimplement the compiler or anything
  under `internal/server`.
- The compiler is Svelte's, unmodified. Its output imports `svelte/internal/client`, so the
  names and signatures exported from `src/internal/client/index.ts` are fixed by it. The
  comment at the top of that file says which of Svelte's exports are missing, and why.

## Architecture

### The runtime

All paths are under `src/internal/client/`.

- **Signals** (`runtime.ts`, `reactivity/sources.ts`, `reactivity/deriveds.ts`): a write marks
  direct readers `DIRTY` and readers behind a derived `MAYBE_DIRTY`. `is_dirty` settles the
  latter by comparing write versions (`wv`). State is in the bit flags of `f` (`constants.ts`).
- **The effect tree** (`reactivity/effects.ts`): components and blocks are nested effects. A
  `block` effect decides what to show, and each thing it shows is a `branch` effect that owns
  its DOM nodes and is paused, resumed or destroyed as a unit. `branch_manager`
  (`dom/blocks/branches.ts`) does this for the blocks that switch between branches (`{#if}`,
  `{#key}`, `{#await}`, `{@render}`, dynamic components and elements). `{#each}` reconciles its
  own items. A branch is only ever paused in an app with transitions: without one it is
  destroyed right away (`pause_effect`).
- **The scheduler** (`reactivity/batch.ts`): this is where svelte-lite departs most from
  Svelte. It is synchronous and has no batch objects. A flush walks the trees and runs what
  renders, then runs the `$effect`s, and repeats until nothing is scheduled. A block that an
  `$effect` makes dirty runs right after that effect, not at the end of the flush.
- **Hydration** (`dom/hydration.ts`): the same code creates and hydrates. `hydrating` says
  which, and `hydrate_node` is a cursor over the server-rendered nodes.
- **Flags** (`flags.ts`): `hydrating` and the `has_*` flags that keep a feature's code out of
  an app without it. See "Keeping the bundle small".
- **Errors** (`errors.ts`, `../shared/errors.ts`): production builds throw numbers. The table
  in `errors.ts` covers both files. A new error takes the next free number, and a number is
  never reused.

Before treating a difference from Svelte as a bug, look for it in README.md under "Behaviour
that differs from Svelte". Events are not delegated, for example.

### The harness

`vitest.config.ts` mirrors Svelte's config and runs inside the submodule. What makes the suite
test svelte-lite is import resolution, all of it in `harness/resolve.ts`:

- `svelte` and `svelte/*` go through the `exports` of this repo's `package.json`.
- A test that imports one of Svelte's internals by path gets the file with the same path under
  `compat/`. `npm run compat:audit` lists the names a shim lacks.
- Svelte's own source may only be loaded if it is the compiler, the server runtime or borrowed.
  Anything else throws `HarnessError`, so no test passes against the wrong implementation.

The browser suite launches Chromium. `harness/playwright.ts` makes that the engine in
`TEST_BROWSER`, and `harness/browsers.ts` lists the tests that fail in an engine with Svelte too.
A test only goes on that list if it fails with `SVELTE_IMPL=upstream` as well.

`harness/reporter.ts` compares each run with `scope.json` and the upstream baseline. API that is
removed on purpose is listed in `harness/removed.ts`, which the harness tests and the type tests
read. Syntax that is rejected is one table, `RULES` in `check/index.ts`, used by
`src/compiler/index.ts`, the Vite plugin and `npm run check:syntax`.

### The Vite plugin

`vite/index.ts` puts the runtime under an app that keeps Svelte's compiler and server runtime,
and `vite/syntax.ts` runs the syntax check there. The plugin is loaded by the app's Vite, so it
only imports types from `vite`, and Svelte's parser from the app and not from `vendor/`.
`vite/syntax.test.ts` runs it in the app in `vite/app`, which has its own `package.json`: this
repo is on the older Vite of Svelte's suite.

## Writing a module

- `src/` mirrors `vendor/svelte/packages/svelte/src`, file for file, with `.ts` in place of `.js`.
- A file that starts with `// @borrowed` re-exports Svelte's module. None do at present
  (`npm run borrowed` lists them). To make such a module svelte-lite's own, replace the whole
  file with an implementation. It keeps the exports that other modules and compiled output use,
  and drops the ones that only serve a feature that is left out.
- A module of the client runtime never imports from `vendor/`. Only the compiler and server
  entry points do. It imports its siblings in `src/` by relative path with the `.ts` extension,
  whether they are borrowed or not.
- Svelte's module is the reference for behaviour. Port what is needed, and leave out the
  code paths for legacy mode, async, custom renderers and the removed deprecated API instead
  of translating them.
- TypeScript is strict. Node.js runs it by removing the types, so syntax that is more than types
  (`enum`, parameter properties) is an error, and JSON is imported `with { type: 'json' }`. Follow Svelte's naming (`snake_case` functions, short field names on
  signals and effects) so that the two stay easy to compare. Tabs for indentation.

## Keeping the bundle small

The point of this project is the size of the JavaScript that reaches the browser. What ships
is decided by what a bundler can prove unused, so:

- A feature's code must not sit in a path every app runs. If `mount()`, `set()`, `get()` or
  an effect's teardown references it, every app pays for it.
- Bundlers do not remove methods of a class that is used. Prefer functions to classes in
  anything every app loads.
- A feature that needs a hook in a hot path gets a module-level flag that only the feature's
  own entry point sets. With nothing importing that entry point, the bundler folds the flag
  to a constant and drops what it guards. `has_deriveds`, `has_effects`, `has_transitions`,
  `has_animations`, `has_boundaries`, `has_stores`, `has_abort_signals`, `has_attachment_keys`
  and `has_selectedcontent` work this way, and so does `hydrating`.
- Vite 8 builds with rolldown and minifies with oxc, and that pair folds a flag only if all of
  this holds. Rollup does not care, so only the Vite 8 column of `npm run size` shows a slip:
  - The flag is declared in `src/internal/client/flags.ts`, which imports nothing, and every
    module that reads it imports it from there. Not through a re-export, and not from a
    module of its own next to its feature: with the cycles between `runtime.ts`, `effects.ts`
    and `batch.ts`, the declaration can end up below a reader, and then it is not a constant.
  - It is read as a condition: `if (flag)`, `flag ? a : b`, `!!flag`. Not as a value:
    `var is_animated = has_animations && ...` and `var was_hydrating = hydrating` keep the flag.
  - The code that it guards does not write it. `set_hydrating` is a variable for that reason.

  `vite/size.test.ts` builds apps with the flags they never set turned into constants by hand,
  and fails if that makes a difference. A new flag is covered once it is in `flags.ts`.
- oxc keeps code at the top level of a module that rollup drops: an array literal with a
  spread, `new` of a class expression, a property read from a global. Such a statement is in
  every app, used or not. Make it a call with `/* @__PURE__ */` in front, like `IS_XHTML`.
- Some code is shaped for the bundler and looks like it could be tidied up. An optional
  parameter without a default value (`should_proxy` in `set`, `fallback_fn` in `each`) and a
  `try` around a call instead of inside the function (`flush_effects`) are deliberate. The
  comment next to each says why. The parameters only help with rollup: rolldown does not look
  at what the callers of a function pass, so on Vite 8 a counter carries the proxy and the
  deriveds. Do not give a helper that every app calls a parameter that few callers pass.
- Code behind `DEV` (from `esm-env`) is free in production builds.
- `npm run size` measures the result, as rollup and as Vite 8 build it. A change that is meant
  to save bytes is not done until it shows there, in both.

## Testing

- `npm run test` has to stay green: every test that is in scope passes. Run a single suite
  or `FILTER=<sample>` while working, and the whole thing before calling something done.
- `npm run check` and `npm run test:unit` have to pass too.
- `npm run test:unit` builds the SvelteKit sites in `realworld/` and uses them in a browser, which
  takes most of its time: `npm run test:unit harness check vite tests` is the rest. A failure there
  that `SVELTE_IMPL=upstream npm run test:unit realworld` does not have is svelte-lite's. Reduce it to
  a case in `tests/regressions.test.ts`, and do not change the site. Two runs at the same time get in
  each other's way, also in different checkouts, as the ports are fixed. `measure.ts` is one too.
- A bug that Svelte's suite has no test for gets a case in `tests/regressions.test.ts`. It has to
  pass with `SVELTE_IMPL=upstream` as well, which shows that it is Svelte's behaviour. The cases
  run in jsdom. One with `browser: true` runs in the headless browser instead (`TEST_BROWSER`
  picks the engine): for what jsdom does not do as a browser does, such as parsing styles.
  A bug that Svelte has too cannot pass there. Its case says what goes wrong in Svelte, with
  `fails_in_svelte`, and then has to fail against Svelte, until Svelte fixes it.
- The suite loads modules one by one with `DEV` on, so it never exercises a folded flag or
  tree-shaking. After touching a flag or anything behind `DEV`, run `npm run test:prod` too, and
  `npm run test:prod -- --rolldown`: Vite 8 does not fold and drop the same code as rollup.
  Neither hydrates. `tests/hydration.test.ts` does that with production builds of both.
- CI (`.github/workflows/ci.yml`) runs all of this on pull requests and on `main`, and the browser
  suite in Chromium, Firefox and WebKit.
- The suite writes compiled samples into `vendor/svelte/.../_output`. Those are ignored by
  git, and two runs at the same time in the same checkout overwrite each other's.
- With `FILTER`, vitest prints a stack trace for out-of-scope tests as well. Go by the exit code
  and the `failed` column of the scoreboard: `unsupported` ones are expected to fail.
- A full run lists the in-scope failures in `.results/lite-failing.txt`.
- Tests that do not run fail the run: in a full run the ones that upstream passes and that are
  skipped or gone, and in any run an error in a suite's setup (no Chromium, for example) or no
  tests at all. Without the upstream baseline, only the last two are noticed.
