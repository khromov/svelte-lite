import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import type { Site } from '../run.ts';

/** After hydration: before it, a click on a button does nothing */
async function open(page: Page, path: string) {
	await page.goto(path, { waitUntil: 'networkidle' });
}

const phone = { width: 390, height: 844 };

export default {
	title: 'Wayside, a company site with a blog and docs',
	description:
		'Marketing site with a blog and docs, nearly all prerendered: mdsvex with its plugins, enhanced-img, mode-watcher, Embla, MiniSearch, Lucide icons, two form actions checked with Valibot, scoped CSS and a variable font',
	port: 4301,
	documented: [
		{
			why: 'an input with a spread keeps the `value` attribute that the server rendered',
			element: 'input',
			attribute: 'value'
		}
	],

	pages: [
		{ label: 'Landing page', path: '/' },
		{ label: 'Pricing', path: '/pricing' },
		{ label: 'Blog index', path: '/blog' },
		{ label: 'Blog post', path: '/blog/exactly-once' },
		{ label: 'Docs page', path: '/docs/verifying-signatures' },
		{ label: 'Contact form', path: '/contact' }
	],
	flows: [
		{
			name: 'landing: sends a test event from the sign',
			async run(page) {
				await open(page, '/');
				const warehouse = page.getByRole('listitem').filter({ hasText: 'etl.acme.dev' });
				// what shows for a moment only is waited for from before the click
				await Promise.all([
					page.locator('button:disabled', { hasText: 'On its way' }).waitFor(),
					warehouse.getByText('503, retry in 1 s').waitFor(),
					warehouse.getByText('200 on attempt 2').waitFor(),
					page.getByRole('button', { name: 'Send a test event' }).click()
				]);
				await page.getByText('Test event 1 delivered to 3 endpoints').waitFor();
				await page.getByRole('button', { name: 'Send a test event' }).click();
				await page.getByText('Test event 2 delivered to 3 endpoints').waitFor();
			}
		},
		{
			name: 'landing: sections appear when they are scrolled to',
			async run(page) {
				await open(page, '/');
				const heading = page.getByRole('heading', { name: '“Did you get it?” has an answer' });
				const opacity = () =>
					heading.evaluate((node) => getComputedStyle(node.closest('.reveal')!).opacity);
				assert.equal(await opacity(), '0');
				await heading.scrollIntoViewIfNeeded();
				await page.mouse.wheel(0, 300);
				await page.waitForFunction(
					() => document.querySelectorAll('.reveal.is-revealed').length >= 7
				);
				// however long the transition takes
				const revealed = await heading.elementHandle();
				await page.waitForFunction(
					(node) => getComputedStyle(node!.closest('.reveal')!).opacity === '1',
					revealed
				);
			}
		},
		{
			name: 'landing: code in another language, remembered in the docs',
			async run(page) {
				await open(page, '/');
				await page.getByRole('tab', { name: 'Node' }).click();
				await page.keyboard.press('ArrowRight');
				await page.getByRole('tab', { name: 'Python', selected: true }).waitFor();
				await page.getByRole('tabpanel').getByText('from wayside import Wayside').waitFor();
				assert(await page.getByText("from '@wayside/node'").isHidden());

				await open(page, '/docs/verifying-signatures');
				await page.getByRole('tab', { name: 'Python', selected: true }).waitFor();
				await page.getByText('from standardwebhooks import Webhook').waitFor();
			}
		},
		{
			name: 'landing: testimonials with buttons and dots',
			async run(page) {
				await open(page, '/');
				const carousel = page.getByRole('region', { name: 'What customers say' });
				await carousel.scrollIntoViewIfNeeded();
				const current = (name: string) => carousel.locator('figure.current', { hasText: name });
				await current('Ines Okafor').waitFor();
				assert(await carousel.getByRole('button', { name: 'Previous' }).isDisabled());
				await carousel.getByRole('button', { name: 'Next' }).click();
				await current('Tomasz Reuter').waitFor();
				assert(await carousel.getByRole('button', { name: 'Previous' }).isEnabled());
				await carousel.getByRole('button', { name: 'Go to 3' }).click();
				await current('Mei Lindqvist').waitFor();
				await carousel.getByRole('button', { name: 'Go to 3', exact: true }).and(page.locator('[aria-current=true]')).waitFor();
				await carousel.getByRole('button', { name: 'Previous' }).click();
				await current('Tomasz Reuter').waitFor();
			}
		},
		{
			name: 'landing: monthly and yearly prices, and the questions',
			async run(page) {
				await open(page, '/');
				const main = page.getByRole('region', { name: 'Main line' });
				await main.getByText('$75').waitFor();
				await main.getByText('$900 once a year').waitFor();
				await page.getByRole('radio', { name: 'Monthly' }).check({ force: true });
				await main.getByText('$90', { exact: true }).waitFor();
				await main.getByText('$75').waitFor({ state: 'detached' });
				assert.equal(await main.getByText('once a year').count(), 0);

				const first = page.getByRole('button', { name: 'What happens to my events' });
				const second = page.getByRole('button', { name: 'What counts as an event?' });
				assert.equal(await first.getAttribute('aria-expanded'), 'true');
				await second.click();
				await page.getByText('One call to the send API').waitFor();
				await page.getByText('runs in three regions').waitFor({ state: 'detached' });
				assert.equal(await first.getAttribute('aria-expanded'), 'false');
				await second.click();
				await page.getByText('One call to the send API').waitFor({ state: 'detached' });
			}
		},
		{
			name: 'dark mode is remembered',
			async run(page) {
				await open(page, '/');
				const dark = () => page.evaluate(() => document.documentElement.classList.contains('dark'));
				const toggle = page.getByRole('button', { name: 'Dark mode' });
				const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
				assert.equal(await dark(), false);
				const light = await background();
				await toggle.click();
				await page.locator('html.dark').waitFor();
				assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
				assert.notEqual(await background(), light);

				await page.goto('/blog');
				assert.equal(await dark(), true);
				await page.locator('button[aria-label="Dark mode"][aria-pressed=true]').waitFor();
				await toggle.click();
				await page.locator('html:not(.dark)').waitFor();
				await page.reload();
				assert.equal(await dark(), false);
			}
		},
		{
			name: 'mobile menu',
			async run(page) {
				await page.setViewportSize(phone);
				await open(page, '/');
				const toggle = page.getByRole('button', { name: 'Menu' });
				const menu = page.getByRole('navigation', { name: 'Mobile' });
				await toggle.click();
				await menu.getByRole('link', { name: 'Docs' }).waitFor();
				assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
				await page.keyboard.press('Escape');
				await menu.waitFor({ state: 'detached' });
				assert(await toggle.evaluate((node) => node === document.activeElement));
				await toggle.click();
				await menu.getByRole('link', { name: 'Blog' }).click();
				await page.waitForURL('**/blog');
				await menu.waitFor({ state: 'detached' });
				await page.getByRole('heading', { level: 1, name: 'Notes from the roadside' }).waitFor();
			}
		},
		{
			name: 'pricing: works out the price for a volume',
			async run(page) {
				await open(page, '/pricing');
				const slider = page.getByRole('slider', { name: 'Events in a month' });
				await page.getByText('5,000,000', { exact: true }).waitFor();
				await page.getByText('You would be on Main line for about $129 a month.').waitFor();
				await slider.fill('8');
				await page.getByText('The other 18,000,000 cost $324').waitFor();
				await slider.press('End');
				await page.getByText('You would be on Trunk, and the price depends').waitFor();
				await slider.press('Home');
				await page.getByText('You would be on Siding for about $0 a month.').waitFor();
			}
		},
		{
			name: 'pricing: compares one plan at a time on a phone',
			async run(page) {
				await page.setViewportSize(phone);
				await open(page, '/pricing');
				const row = page.getByRole('row', { name: 'History' });
				assert.equal(await row.getByRole('cell').innerText(), '30 days');
				await page.getByRole('combobox', { name: 'Plan' }).selectOption('Trunk');
				await page.getByRole('columnheader', { name: 'Trunk' }).waitFor();
				assert.equal(await row.getByRole('cell').innerText(), '13 months');
			}
		},
		{
			name: 'blog: filters by tag, opens a post and goes on to the next',
			async run(page) {
				await open(page, '/blog');
				const posts = page.getByRole('article');
				const filter = page.getByRole('navigation', { name: 'Filter by tag' });
				assert.equal(await posts.count(), 8);
				await filter.getByRole('link', { name: 'security' }).click();
				await page.waitForURL('**/blog/tag/security');
				await page.getByRole('link', { name: 'Exactly once is a promise' }).waitFor({ state: 'detached' });
				assert.equal(await posts.count(), 2);
				assert.equal(await filter.locator('[aria-current=page]').innerText(), 'security');
				await filter.getByRole('link', { name: 'All' }).click();
				await page.waitForURL('**/blog');
				await page.getByRole('link', { name: 'Exactly once is a promise you keep yourself' }).click();
				await page.waitForURL('**/blog/exactly-once');
				await page.getByRole('heading', { level: 1, name: 'Exactly once is a promise' }).waitFor();
				assert.match(await page.title(), /^Exactly once is a promise you keep yourself/);

				const pager = page.getByRole('navigation', { name: 'Other posts' });
				await pager.getByRole('link', { name: 'Next Backoff that does not' }).click();
				await page.waitForURL('**/blog/backoff-that-helps');
				await page.getByRole('heading', { level: 1, name: 'Backoff that does not' }).waitFor();
				assert.equal(await pager.getByRole('link', { name: 'Next' }).count(), 0);
				// the table of contents is that of the new post
				await page.getByRole('link', { name: 'Jitter is not optional' }).first().waitFor();
				await page.goBack();
				await page.getByRole('heading', { level: 1, name: 'Exactly once is a promise' }).waitFor();
			}
		},
		{
			name: 'blog: the table of contents follows',
			async run(page) {
				await open(page, '/blog/signatures');
				const toc = page.getByRole('navigation', { name: 'On this page' });
				const active = (text: string) =>
					toc.locator('a[aria-current=true]', { hasText: text }).waitFor();
				await active('Sign the bytes, not the object');
				await page.locator('#compare-in-constant-time').evaluate((node) => node.scrollIntoView());
				await active('Compare in constant time');
				await toc.getByRole('link', { name: 'Leave room for a second secret' }).click();
				await active('Leave room for a second secret');
				assert.match(page.url(), /#leave-room-for-a-second-secret$/);
				await page.evaluate(() => scrollTo(0, 0));
				await active('Sign the bytes, not the object');
			}
		},
		{
			name: 'blog: the calculator in a post',
			async run(page) {
				await open(page, '/blog/backoff-that-helps');
				const calculator = page.getByRole('group', { name: 'Backoff calculator' });
				const rows = calculator.getByRole('listitem');
				assert.equal(await rows.count(), 8);
				await calculator.getByText('Gives up at the latest after 4 h 33 min.').waitFor();
				await calculator.getByRole('slider', { name: 'Attempts' }).fill('4');
				assert.equal(await rows.count(), 3);
				await calculator.getByRole('slider', { name: 'First delay' }).fill('10');
				await calculator.getByRole('slider', { name: 'Factor' }).fill('2');
				await calculator.getByText('0 to 40 s').waitFor();
				await calculator.getByRole('checkbox', { name: 'Full jitter' }).uncheck();
				await calculator.getByText('Gives up after 1 min 10 s.').waitFor();
				assert.equal(await rows.nth(2).innerText().then((text) => text.replace(/\s+/g, ' ')), '4 40 s');
			}
		},
		{
			name: 'docs: search with the keyboard',
			async run(page) {
				await open(page, '/docs');
				await page.keyboard.press('ControlOrMeta+k');
				const dialog = page.getByRole('dialog', { name: 'Search the docs' });
				const input = dialog.getByRole('combobox');
				await dialog.waitFor();
				assert(await input.evaluate((node) => node === document.activeElement));
				await input.fill('repl');
				await dialog.getByRole('option').nth(1).waitFor();
				assert.match(await dialog.getByRole('option', { selected: true }).innerText(), /^Replay/);
				assert((await dialog.locator('mark').count()) > 0);
				await page.keyboard.press('ArrowDown');
				assert.equal(await input.getAttribute('aria-activedescendant'), 'hit-1');
				await page.keyboard.press('ArrowUp');
				await page.keyboard.press('Enter');
				await page.waitForURL('**/docs/retries-and-replay#replay');
				await dialog.waitFor({ state: 'hidden' });
				await page.getByRole('heading', { level: 1, name: 'Retries and replay' }).waitFor();

				await page.getByRole('button', { name: 'Search the docs' }).click();
				assert.equal(await input.inputValue(), '');
				await input.fill('zeppelin');
				await dialog.getByText('Nothing about “zeppelin”').waitFor();
				await page.keyboard.press('Escape');
				await dialog.waitFor({ state: 'hidden' });
				await page.keyboard.press('/');
				await dialog.waitFor();
				await dialog.getByRole('button', { name: 'Close' }).click();
				await dialog.waitFor({ state: 'hidden' });
			}
		},
		{
			name: 'docs: pages, tabs and the copy button',
			async run(page) {
				await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
				await open(page, '/docs');
				const nav = page.getByRole('navigation', { name: 'Documentation' });
				await nav.getByRole('link', { name: 'Quickstart' }).click();
				await page.getByRole('heading', { level: 1, name: 'Quickstart' }).waitFor();
				assert.equal(await nav.locator('[aria-current=page]').innerText(), 'Quickstart');

				// both sets of tabs switch
				await page.getByRole('tab', { name: 'pnpm' }).first().click();
				assert.equal(await page.getByRole('tab', { name: 'pnpm', selected: true }).count(), 2);

				const block = page.getByRole('figure').filter({ hasText: 'pnpm add @wayside/node' });
				await block.hover();
				await block.getByRole('button', { name: 'Copy code' }).click();
				await block.getByRole('button', { name: 'Copied' }).waitFor();
				assert.equal(
					(await page.evaluate(() => navigator.clipboard.readText())).trim(),
					'pnpm add @wayside/node'
				);
				await block.getByRole('button', { name: 'Copy code' }).waitFor();
			}
		},
		{
			name: 'docs: the list of pages on a phone',
			async run(page) {
				await page.setViewportSize(phone);
				await open(page, '/docs');
				const nav = page.getByRole('navigation', { name: 'Documentation' });
				assert(await nav.isHidden());
				await page.getByRole('button', { name: 'All pages' }).click();
				await nav.getByRole('link', { name: 'Errors and limits' }).click();
				await page.getByRole('heading', { level: 1, name: 'Errors and limits' }).waitFor();
				await nav.waitFor({ state: 'hidden' });
			}
		},
		{
			name: 'contact: mistakes are explained, then it is sent',
			async run(page) {
				await open(page, '/pricing');
				await page.getByRole('link', { name: 'Talk to us' }).last().click();
				await page.waitForURL('**/contact?topic=sales');
				const topic = page.getByRole('combobox', { name: 'What is it about?' });
				assert.equal(await topic.inputValue(), 'sales');

				const name = page.getByRole('textbox', { name: 'Name' });
				const email = page.getByRole('textbox', { name: 'Email', exact: true });
				const message = page.getByRole('textbox', { name: 'Message' });
				await name.fill('Ada Lovelace');
				await email.fill('ada at example');
				await message.fill('Too short');
				await page.getByText('9 of 4,000 characters').waitFor();
				await topic.selectOption('Trying it out');
				await page.getByRole('button', { name: 'Send' }).click();

				await page.getByText('This does not look like an email address.').waitFor();
				await page.getByText('A sentence or two more').waitFor();
				assert.equal(await name.inputValue(), 'Ada Lovelace');
				assert.equal(await email.inputValue(), 'ada at example');
				assert.equal(await topic.inputValue(), 'trial');
				assert.equal(await email.getAttribute('aria-invalid'), 'true');
				assert.equal(await name.getAttribute('aria-invalid'), null);
				assert(await email.evaluate((node) => node === document.activeElement));

				await email.fill('ada@example.com');
				await message.fill('We send about four million events a month and would like to try this.');
				await page.getByRole('button', { name: 'Send' }).click();
				await page.getByRole('heading', { name: 'Thank you, Ada' }).waitFor();
				await page.getByText('the answer goes to ada@example.com').waitFor();
			}
		},
		{
			name: 'newsletter: from the footer of a static page',
			async run(page) {
				await open(page, '/about');
				const form = page.getByRole('contentinfo').locator('form');
				const email = form.getByRole('textbox');
				// fine for the browser, but not for the server
				await email.fill('ada@example');
				await form.getByRole('button', { name: 'Sign up' }).click();
				await form.getByText('This does not look like an email address.').waitFor();
				assert.equal(await email.getAttribute('aria-invalid'), 'true');
				assert.equal(await email.inputValue(), 'ada@example');
				await email.fill('Ada@example.com');
				await form.getByRole('button', { name: 'Sign up' }).click();
				await form.getByText('We sent a link to ada@example.com').waitFor();
				assert.equal(await email.inputValue(), '');
				assert.equal(new URL(page.url()).pathname, '/about');
				await email.fill('ada@example.com');
				await form.getByRole('button', { name: 'Sign up' }).click();
				await form.getByText('You are on the list already').waitFor();
			}
		},
		{
			name: 'a page that does not exist',
			async run(page) {
				const response = await page.goto('/blog/no-such-post', { waitUntil: 'networkidle' });
				assert.equal(response?.status(), 404);
				await page.getByRole('heading', { name: 'This road ends here' }).waitFor();
				await page.getByRole('main').getByRole('link', { name: 'Open the docs' }).click();
				await page.getByRole('heading', { level: 1, name: 'What Wayside does' }).waitFor();
			}
		},
		{
			name: 'legal pages, feed and sitemap',
			async run(page) {
				await open(page, '/about');
				await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
				await page.getByRole('heading', { level: 1, name: 'Privacy' }).waitFor();
				await page.getByText('In force since 1 April 2026').waitFor();

				const feed = await (await page.request.get('/blog/rss.xml')).text();
				assert.equal(feed.match(/<item>/g)?.length, 8);
				const sitemap = await (await page.request.get('/sitemap.xml')).text();
				assert.match(sitemap, /https:\/\/wayside\.example\/docs\/routing-rules/);
			}
		}
	]
} satisfies Site;
