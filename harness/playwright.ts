/**
 * Stands in for `@playwright/test` when the upstream browser suite imports it. The suite only
 * launches Chromium. With `TEST_BROWSER` set to another engine, what it launches is that one.
 *
 * `TEST_BROWSER_PATH` is for a system that the build of Playwright's version does not run on:
 * the executable of another build.
 */
import * as playwright from '@playwright/test';
import { get_browser } from './browsers.ts';

export * from '@playwright/test';

const engine = playwright[get_browser()];
const executablePath = process.env.TEST_BROWSER_PATH || undefined;

export const chromium: Pick<playwright.BrowserType, 'launch'> = {
	launch: (options) => engine.launch({ executablePath, ...options })
};
