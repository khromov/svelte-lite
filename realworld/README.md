# Real-world sites

SvelteKit sites of different kinds, each built twice: with Svelte's own client runtime and with
svelte-lite's. They are a part of `npm run test:unit`, and `measure.ts` compares what their pages load.

```sh
npm run setup                                      # installs what the sites need too
npm run test:unit realworld                        # build and test all of them
SITE=shop npm run test:unit realworld              # one
SVELTE_IMPL=upstream npm run test:unit realworld   # the same on Svelte, to tell whose failure it is
SLOW=6 npm run test:unit realworld                 # with a slower CPU, which shows what a flow does not wait for

node realworld/measure.ts                          # measure all of them (and test them, on both)
node realworld/measure.ts shop --no-build
```

A test is a flow (what a visitor does, with assertions) or a page, whose DOM has to be the one that
Svelte makes. `run.ts` is what the tests and `measure.ts` have in common.

## Results

24 December 2026, Svelte 5.63.0, SvelteKit 3.7.0, Vite 8.4.5. First visit to a page, everything that
the browser fetches, gzipped. The last column is the change of the whole page: HTML, JavaScript,
CSS, fonts and images. `results/*.json` has the rest, with brotli and where the bytes come from.

| Site | Page | JavaScript, Svelte | svelte-lite | Saved | | Whole page |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| conduit | Home | 47.6 kB | 40.2 kB | 7.4 kB | −15.5% | −2.4% |
| conduit | Home, signed in | 47.6 kB | 40.2 kB | 7.4 kB | −15.5% | −2.6% |
| conduit | Article | 48.5 kB | 41.1 kB | 7.4 kB | −15.2% | −2.5% |
| conduit | Profile | 48.3 kB | 40.9 kB | 7.4 kB | −15.3% | −2.8% |
| conduit | Editor | 46.2 kB | 38.8 kB | 7.4 kB | −16.0% | −3.2% |
| content | Landing page | 83.5 kB | 75.2 kB | 8.3 kB | −10.0% | −4.3% |
| content | Pricing | 67.0 kB | 58.7 kB | 8.3 kB | −12.4% | −7.0% |
| content | Blog index | 63.4 kB | 55.1 kB | 8.3 kB | −13.0% | −5.6% |
| content | Blog post | 70.2 kB | 62.0 kB | 8.3 kB | −11.8% | −5.3% |
| content | Docs page | 72.4 kB | 64.1 kB | 8.3 kB | −11.4% | −5.5% |
| content | Contact form | 62.1 kB | 53.8 kB | 8.3 kB | −13.3% | −7.5% |
| shop | Home | 80.5 kB | 71.6 kB | 8.9 kB | −11.0% | −3.3% |
| shop | Category | 82.8 kB | 73.9 kB | 8.9 kB | −10.7% | −4.6% |
| shop | Product | 96.3 kB | 87.4 kB | 8.9 kB | −9.2% | −3.8% |
| shop | Search results | 77.8 kB | 69.0 kB | 8.8 kB | −11.4% | −2.9% |
| shop | Cart | 75.9 kB | 67.0 kB | 8.8 kB | −11.7% | −5.6% |
| shop | Checkout | 66.3 kB | 57.5 kB | 8.8 kB | −13.2% | −6.0% |
| dashboard | Sign-in | 109.5 kB | 101.3 kB | 8.2 kB | −7.5% | −4.4% |
| dashboard | Overview | 353.3 kB | 346.5 kB | 6.8 kB | −1.9% | −1.5% |
| dashboard | Customers | 263.2 kB | 256.3 kB | 6.9 kB | −2.6% | −1.9% |
| dashboard | Customer | 410.7 kB | 404.1 kB | 6.6 kB | −1.6% | −1.3% |
| dashboard | Board | 277.1 kB | 270.2 kB | 6.8 kB | −2.5% | −1.9% |
| dashboard | Settings | 260.6 kB | 253.7 kB | 6.9 kB | −2.6% | −2.0% |

- `content` is a marketing site with a blog and docs, `shop` an online shop, `dashboard` the admin of
  a SaaS product made with shadcn-svelte, and `conduit` the clone of Medium of the RealWorld project.
- **The saving is about the same on every page**: 7 to 9 kB (6 to 8 kB with brotli). The runtime
  itself gets 31 to 39% smaller. What that is in percent depends on how much else there is.
- It is less than for the apps of `npm run size`, since a page of SvelteKit also has about 50 kB
  (minified) of SvelteKit, which is the same in both builds, and uses more of the runtime.
- `dashboard` is compared with `runes: true` in both builds, which svelte-lite needs there. Against
  Svelte with the setting that `sv create` generates, it saves 9 to 10 kB per page (2.3% to 8.1%).
- The images are illustrations and there are no scripts of third parties. With photos and analytics
  the whole pages would be heavier, and the last column smaller.

### What did not work

- `bits-ui`, `svelte-sonner` and `layerchart` need `runes: true`: each has components without any
  runes, which Svelte compiles in legacy mode if it is left to choose.
- `sveltekit-superforms` fails through its main entry point, which exports a legacy component
  (`SuperDebug`). Its `/client`, `/server` and `/adapters` work.
- `value` in a spread on an SVG element becomes an attribute, and `style` in a spread is written
  again on hydration. Neither is visible.

The sites also turned up two things that were left out of svelte-lite and are back: `defaultValue` in
a spread, without which a `Select` of bits-ui in a form sent its first value again after a reset, and
the correction of an input whose `bind:value` setter refuses what was typed (a card number, a price
range). They cost about 0.1 kB per page, which is in the table.

## Rules for a site

The numbers are only worth something if the sites are what people really build.

- Write it as a good SvelteKit developer would for a client: Svelte 5 with runes, TypeScript,
  server `load` functions, form actions, error pages, `<svelte:head>` with meta tags, accessible
  markup, responsive CSS. Use the libraries that such a site would use. Do not pick or avoid a
  feature, a library or a way of writing something because of what it does to the size, or because
  of what svelte-lite supports.
- Both builds come from the same source. `RUNTIME` is only read in `vite.config.ts`, and nothing
  there but the plugin and the output directory depends on it.
- If svelte-lite rejects a library or some syntax, write down what, where and the message, before
  anything else. Then make the smallest change that gets around it, for both builds. That
  something did not work is a result, and goes in the report.
- If a page behaves differently with svelte-lite, look for it in the README of the repo under
  "Behaviour that differs from Svelte". Reduce it to a small component. Do not change `src/` or
  `vite/`, and do not hide it by changing the site or a flow without saying so.
- Self-contained: no requests to other hosts from the browser or the server, no database (data in
  memory or in files), fonts from `@fontsource*`, images as files in the site. Deterministic: two
  loads of a page give the same HTML, so no random content, and dates relative to a fixed day.
- `svelte`, `vite`, `@sveltejs/*` stay at the versions in the template.

`site.ts` lists the pages to measure and the flows: what a visitor does, with assertions, against
both builds. They have to cover every interactive part of the site, since a page that is smaller
but broken is not an improvement. `Site` in `run.ts` describes the rest. A flow waits for what an
action leads to, and never for a time: it has to pass with `SLOW=6` as well.
