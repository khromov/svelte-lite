/**
 * The engines that the browser suite can run in. Svelte runs it in Chromium only, and so does
 * `bun run test`. `TEST_BROWSER=firefox bun run test runtime-browser` runs it in another one.
 */
import { without_variant } from './scope.ts';

const BROWSERS = ['chromium', 'firefox', 'webkit'] as const;

/** Playwright's name for the engine. WebKit is the one of Safari */
export type Browser = (typeof BROWSERS)[number];

export function get_browser(env: Record<string, string | undefined> = process.env): Browser {
	const value = env.TEST_BROWSER || 'chromium';
	const browser = BROWSERS.find((name) => name === value);

	if (!browser) throw new Error(`TEST_BROWSER must be one of ${BROWSERS.join(', ')}, got "${value}"`);

	return browser;
}

const CUSTOMIZED_BUILT_INS = 'WebKit does not have customized built-in elements (`<button is="...">`)';

/**
 * The samples of the browser suite that fail in an engine with Svelte itself, and why. They are
 * expected to fail with svelte-lite as well. One that only fails with svelte-lite is a bug, and
 * does not belong here: `SVELTE_IMPL=upstream` tells which it is
 */
const FAILS_IN: Record<Browser, Record<string, string>> = {
	chromium: {},
	firefox: {
		'bind-focused-global': 'Tabbing out of an iframe or the page moves the focus elsewhere in Firefox'
	},
	webkit: {
		'bind-focused-global':
			'WebKit does not focus a button that is clicked on macOS, and on Linux tabbing out of an ' +
			'iframe or the page moves the focus elsewhere',
		'extended-builtin': CUSTOMIZED_BUILT_INS,
		'hydration-attribute-custom-elements': CUSTOMIZED_BUILT_INS
	}
};

/** The reason that a test cannot pass in an engine, with Svelte or svelte-lite, if there is one */
export function engine_reason(browser: Browser, suite: string, name: string): string | null {
	if (suite !== 'runtime-browser') return null;

	// `runtime-browser > bind-focused-global (dom)` → `bind-focused-global`
	const sample = without_variant(name.split(' > ').at(-1)!);
	return FAILS_IN[browser][sample] ?? null;
}
