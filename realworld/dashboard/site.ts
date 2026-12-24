import type { Page } from 'playwright';
import type { Site } from '../run.ts';

async function signIn(page: Page) {
	await page.goto('/login', { waitUntil: 'networkidle' });
	await page.getByLabel('Work email').fill('robin@cadence.example');
	await page.getByLabel('Password', { exact: true }).fill('demo-cadence');
	await page.getByRole('button', { name: 'Sign in' }).click();
	await page.waitForURL('**/overview');
	await page.getByRole('heading', { name: 'Overview', level: 1 }).waitFor();
}

/** Signs in and goes to a page, in a full load, so that it is hydrated and not rendered in the browser */
async function open(page: Page, path: string) {
	await signIn(page);
	await page.goto(path, { waitUntil: 'networkidle' });
}

function equal(actual: unknown, expected: unknown, what: string) {
	if (JSON.stringify(actual) !== JSON.stringify(expected)) {
		throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
	}
}

const toast = (page: Page, text: string | RegExp) => page.locator('[data-sonner-toast]').filter({ hasText: text }).first();

/** Waits until a function of the page gives this value */
async function until<T>(read: () => Promise<T>, expected: T, what: string) {
	const end = Date.now() + 5000;
	let actual = await read();
	while (JSON.stringify(actual) !== JSON.stringify(expected) && Date.now() < end) {
		await new Promise((resolve) => setTimeout(resolve, 50));
		actual = await read();
	}
	equal(actual, expected, what);
}

/** Opens a select by its label, and picks an option */
async function choose(page: Page, control: string | RegExp, option: string | RegExp) {
	await page.getByLabel(control, { exact: true }).click();
	await page.getByRole('option', { name: option }).click();
	await page.locator('[data-slot=select-content]').waitFor({ state: 'detached' });
}

/**
 * Waits until superforms is done with a form that it did not accept. It shows the errors, writes
 * the values that were sent to the fields once more, and moves the focus to the first wrong one
 */
const rejected = (page: Page, field: string) =>
	page.waitForFunction((name) => (document.activeElement as HTMLInputElement | null)?.name === name, field);

const cardsOf = (page: Page, column: string) =>
	page.getByRole('list', { name: column, exact: true }).locator('h3').allInnerTexts();

const names = (page: Page) => page.locator('tbody tr td:nth-child(2) a > span:first-child').allInnerTexts();
const count = (page: Page) => page.getByText(/of [\d,]+ customers$/).innerText();
/** Other flows add and delete customers */
const total = async (page: Page) => Number(/of ([\d,]+) customers$/.exec(await count(page))![1].replace(',', ''));

export default {
	title: 'Cadence',
	description:
		'The admin of a SaaS product: shadcn-svelte on bits-ui, layerchart, TanStack Table, superforms with zod, svelte-dnd-action, sonner and Tailwind CSS',
	port: 4303,
	documented: [
		{
			why: 'an <input> with a spread keeps the `value` attribute that the server rendered',
			pattern: /(?<=<input [^>]*?) value="[^"]*"/g
		},
		{
			why: '`value` in a spread on an SVG <text> of layerchart is an attribute, and not a property',
			pattern: /(?<=<text\b[^>]*?) value="[^"]*"/g
		}
	],
	pages: [
		{ label: 'Sign-in', path: '/login' },
		{ label: 'Overview', path: '/overview', before: signIn },
		{ label: 'Customers', path: '/customers', before: signIn },
		{ label: 'Customer', path: '/customers/cus-1005', before: signIn },
		{ label: 'Board', path: '/board', before: signIn },
		{ label: 'Settings', path: '/settings/workspace', before: signIn }
	],
	flows: [
		{
			name: 'is sent to the sign-in page, makes mistakes there, and gets to where it was going',
			async run(page) {
				await page.goto('/customers/cus-1005?tab=contacts', { waitUntil: 'networkidle' });
				await page.waitForURL('**/login?redirectTo=*');

				await page.getByRole('button', { name: 'Sign in' }).click();
				await page.getByText('Enter your email address').waitFor();
				await page.getByText('Enter your password').waitFor();

				await page.getByLabel('Work email').fill('robin@cadence.example');
				await page.getByLabel('Password', { exact: true }).fill('wrong');
				await page.getByRole('button', { name: 'Show password' }).click();
				equal(await page.getByLabel('Password', { exact: true }).getAttribute('type'), 'text', 'type of the password');
				equal(await page.getByLabel('Password', { exact: true }).inputValue(), 'wrong', 'the password');
				await page.getByRole('button', { name: 'Sign in' }).click();
				await page.getByText('The email address or the password is not right').waitFor();
				equal(await page.getByLabel('Work email').inputValue(), 'robin@cadence.example', 'the email address');

				await page.getByLabel('Password', { exact: true }).fill('demo-cadence');
				await page.getByLabel('Keep me signed in').click();
				await page.getByRole('button', { name: 'Sign in' }).click();
				await page.waitForURL('**/customers/cus-1005?tab=contacts');
				await page.getByRole('tab', { name: 'Contacts', selected: true }).waitFor();
			}
		},
		{
			name: 'signs out with the menu of the account',
			async run(page) {
				await signIn(page);
				await page.getByRole('button', { name: 'Account of Robin Ekström' }).click();
				await page.getByRole('menuitem', { name: 'Sign out' }).click();
				await page.waitForURL('**/login');
				await page.goto('/overview');
				await page.waitForURL('**/login?redirectTo=*');
			}
		},
		{
			name: 'changes the period of the overview, with a preset and in the calendar',
			async run(page) {
				await open(page, '/overview');
				await page.getByText('At the end of each week').waitFor();
				const kpi = page.getByRole('region', { name: 'Key figures' });
				const before = await kpi.innerText();

				await page.getByRole('button', { name: /^Date range/ }).click();
				await page.getByRole('button', { name: 'Last 30 days' }).click();
				await page.waitForURL('**/overview?from=2026-11-01&to=2026-11-30');
				await page.getByText('At the end of each day').waitFor();
				if ((await kpi.innerText()) === before) throw new Error('The key figures did not change');

				await page.getByRole('button', { name: 'Date range: Last 30 days' }).click();
				await page.getByRole('button', { name: 'Previous' }).click();
				await page.getByRole('button', { name: 'Previous' }).click();
				await page.getByRole('button', { name: /September 7, 2026/ }).click();
				const apply = page.getByRole('button', { name: 'Apply' });
				equal(await apply.isDisabled(), true, 'Apply is disabled with half a range');
				await page.getByRole('button', { name: /October 9, 2026/ }).click();
				await apply.click();
				await page.waitForURL('**/overview?from=2026-09-07&to=2026-10-09');
				await page.getByRole('button', { name: 'Date range: Sep 7, 2026 – Oct 9, 2026' }).waitFor();

				await page.goBack();
				await page.getByRole('button', { name: 'Date range: Last 30 days' }).waitFor();
			}
		},
		{
			name: 'reads the charts: tooltip, legend, and as a table',
			async run(page) {
				await open(page, '/overview');
				const revenue = page.locator('[data-slot=card]').filter({ hasText: 'Recurring revenue by plan' });
				const plot = (await revenue.locator('[data-slot=chart]').boundingBox())!;
				await page.mouse.move(plot.x + plot.width * 0.4, plot.y + plot.height * 0.4);
				await page.mouse.move(plot.x + plot.width * 0.5, plot.y + plot.height * 0.5);
				const tooltip = page.locator('.lc-tooltip-container').filter({ hasText: 'Enterprise' });
				await tooltip.waitFor();
				equal(/^[A-Z][a-z]{2} \d+, 2026/.test(await tooltip.innerText()), true, 'a date is on top of the tooltip');
				equal((await tooltip.innerText()).match(/\$[\d,]+/g)?.length, 4, 'amounts in the tooltip');
				await page.mouse.move(5, 5);
				await tooltip.waitFor({ state: 'detached' });

				const areas = () => revenue.locator('path.lc-area-path').count();
				await until(areas, 4, 'areas');
				await revenue.getByRole('button', { name: 'Growth' }).click();
				await until(areas, 1, 'areas with one plan selected in the legend');
				await revenue.getByRole('button', { name: 'Growth' }).click();
				await until(areas, 4, 'areas with all plans again');

				await revenue.getByRole('radio', { name: 'Table' }).click();
				equal(await revenue.locator('tbody tr').count(), 13, 'rows of the table');
				await revenue.getByRole('row', { name: /Nov 30, 2026/ }).waitFor();
				await revenue.getByRole('radio', { name: 'Chart' }).click();
				await until(areas, 4, 'areas after the table');

				const movements = page.locator('[data-slot=card]').filter({ hasText: 'New and churned customers' });
				const bars = (await movements.locator('[data-slot=chart]').boundingBox())!;
				await page.mouse.move(bars.x + bars.width * 0.4, bars.y + bars.height * 0.4);
				await page.mouse.move(bars.x + bars.width * 0.5, bars.y + bars.height * 0.5);
				await page.locator('.lc-tooltip-container').filter({ hasText: 'Week of' }).waitFor();
			}
		},
		{
			name: 'sorts and pages through the customers',
			async run(page) {
				await open(page, '/customers');
				const all = await total(page);
				equal((await names(page))[0], 'Solstice Yoga North', 'the largest customer');

				await page.getByRole('button', { name: 'Customer', exact: true }).click();
				await page.getByRole('menuitem', { name: 'Ascending' }).click();
				await until(async () => (await names(page))[0], 'Alder & Finch', 'the first by name');
				equal(await page.getByRole('columnheader', { name: 'Customer' }).getAttribute('aria-sort'), 'ascending', 'aria-sort');
				const first = await names(page);
				equal(first, first.toSorted((a, b) => a.localeCompare(b)), 'the order of the names');

				await page.getByRole('button', { name: 'Next page' }).click();
				await page.getByText('Page 2 of 17').waitFor();
				equal(await count(page), `11–20 of ${all} customers`, 'the rows shown');
				await page.getByRole('button', { name: 'Last page' }).click();
				await page.getByText('Page 17 of 17').waitFor();
				equal((await names(page)).length, all - 160, 'rows on the last page');
				equal(await page.getByRole('button', { name: 'Next page' }).isDisabled(), true, 'there is no next page');
				await page.getByRole('button', { name: 'First page' }).click();

				await page.getByLabel('Rows').click();
				await page.getByRole('option', { name: '25' }).click();
				await page.getByText('Page 1 of 7').waitFor();
				equal((await names(page)).length, 25, 'rows with 25 per page');
			}
		},
		{
			name: 'filters the customers, and chooses the columns',
			async run(page) {
				await open(page, '/customers');
				const all = await total(page);
				await page.getByLabel('Filter customers').fill('clinics');
				await until(() => count(page), '1–7 of 7 customers', 'with "clinics" in the name');

				await page.getByRole('button', { name: 'Reset' }).click();
				await until(() => count(page), `1–10 of ${all} customers`, 'after the reset');
				equal(await page.getByLabel('Filter customers').inputValue(), '', 'the filter after the reset');

				await page.getByRole('button', { name: 'Status' }).first().click();
				await page.getByRole('option', { name: /^Past due/ }).click();
				await page.getByRole('option', { name: /^Trial/ }).click();
				await page.keyboard.press('Escape');
				await page.getByRole('button', { name: 'Status Trial Past due' }).waitFor();
				const statuses = new Set(await page.locator('tbody td:nth-child(3)').allInnerTexts());
				for (const status of statuses) equal(['Past due', 'Trial'].includes(status.trim()), true, `status ${status}`);

				await page.getByRole('button', { name: 'Plan' }).first().click();
				await page.getByPlaceholder('Plan').fill('ent');
				await page.keyboard.press('Enter');
				await page.keyboard.press('Escape');
				await until(async () => [...new Set(await page.locator('tbody td:nth-child(4)').allInnerTexts())], ['Enterprise'], 'the plans');

				await page.getByLabel('Filter customers').fill('there is no such customer');
				await page.getByText('No customer matches these filters.').waitFor();
				await page.getByRole('button', { name: 'Reset' }).click();

				await page.getByRole('button', { name: 'Columns' }).click();
				await page.getByRole('menuitemcheckbox', { name: 'Seats' }).click();
				await page.getByRole('menuitemcheckbox', { name: 'Renews' }).click();
				await page.keyboard.press('Escape');
				await page.getByRole('columnheader', { name: 'Seats' }).waitFor({ state: 'detached' });
				await page.getByRole('columnheader', { name: 'Renews' }).waitFor();
				await page.getByRole('button', { name: 'Owner' }).click();
				await page.getByRole('menuitem', { name: 'Hide column' }).click();
				await page.getByRole('columnheader', { name: 'Owner' }).waitFor({ state: 'detached' });
			}
		},
		{
			name: 'selects customers and changes them together',
			async run(page) {
				await open(page, '/customers');
				await page.getByLabel('Select Rowan & Pike').click();
				await page.getByText('1 selected').waitFor();
				equal(await page.getByLabel('Select all on this page').getAttribute('aria-checked'), 'mixed', 'the box for all');
				await page.getByLabel('Select all on this page').click();
				await page.getByText('10 selected').waitFor();
				await page.getByLabel('Select Rowan & Pike').click();
				await page.getByText('9 selected').waitFor();

				const download = page.waitForEvent('download');
				await page.getByRole('toolbar').getByRole('link', { name: 'Export' }).click();
				equal((await download).suggestedFilename(), 'customers.csv', 'the name of the export');

				await page.getByRole('button', { name: 'Change owner' }).click();
				await page.getByRole('menuitem', { name: 'Amara Okafor' }).click();
				await toast(page, 'Amara Okafor now owns 9 customers').waitFor();
				await page.getByRole('toolbar').waitFor({ state: 'detached' });
				const owners = await page.locator('tbody td:nth-child(8)').allInnerTexts();
				equal(owners.filter((owner) => owner.includes('Amara')).length, 9, 'rows of Amara');
			}
		},
		{
			name: 'deletes customers after a question',
			async run(page) {
				await open(page, '/customers');
				await page.getByLabel('Filter customers').fill('zephyr');
				await until(() => count(page), '1–3 of 3 customers', 'with "zephyr" in the name');
				await page.getByRole('button', { name: 'Actions for Zephyr Cycles Group' }).click();
				await page.getByRole('menuitem', { name: 'Delete…' }).click();
				const dialog = page.getByRole('alertdialog');
				await dialog.getByText('Delete Zephyr Cycles Group?').waitFor();
				await dialog.getByRole('button', { name: 'Cancel' }).click();
				await dialog.waitFor({ state: 'detached' });
				equal(await count(page), '1–3 of 3 customers', 'after cancelling');

				await page.getByLabel('Select Zephyr Cycles North').click();
				await page.getByLabel('Select Zephyr Cycles Group').click();
				await page.getByRole('toolbar').getByRole('button', { name: 'Delete' }).click();
				await dialog.getByText('Delete 2 customers?').waitFor();
				await dialog.getByRole('button', { name: 'Delete' }).click();
				await toast(page, 'Deleted 2 customers').waitFor();
				await until(() => count(page), '1–1 of 1 customers', 'after deleting');
				await dialog.waitFor({ state: 'detached' });
			}
		},
		{
			name: 'adds a customer, with mistakes that are pointed out',
			async run(page) {
				await open(page, '/customers');
				await page.getByRole('button', { name: 'New customer' }).click();
				const dialog = page.getByRole('dialog', { name: 'New customer' });
				await dialog.getByLabel('Company').fill('A');
				await dialog.getByLabel('Domain').fill('not a domain');
				await dialog.getByRole('button', { name: 'Start trial' }).click();
				await dialog.getByText('Enter at least 2 characters').waitFor();
				await dialog.getByText('Enter a domain such as acme.com').waitFor();
				await rejected(page, 'name');
				equal(await dialog.getByLabel('Company').getAttribute('aria-invalid'), 'true', 'aria-invalid');

				await dialog.getByLabel('Company').fill('Aurora Diners');
				await dialog.getByLabel('Domain').fill('aurora.example');
				await dialog.getByLabel('Contact', { exact: true }).fill('Vera Lind');
				await dialog.getByLabel('Email of the contact').fill('vera@aurora.example');
				await choose(page, 'Plan', /^Scale/);
				await dialog.getByLabel('Seats').fill('45');
				await choose(page, 'Owner', 'Jonas Weber');
				await dialog.getByRole('button', { name: 'Start trial' }).click();
				await page.waitForURL(/\/customers\/cus-\d+$/);
				await page.getByRole('heading', { name: 'Aurora Diners', level: 1 }).waitFor();
				await page.getByText('Jonas Weber').waitFor();
				await page.getByText('1 / 45').waitFor();
				await page.getByRole('tab', { name: 'Invoices' }).click();
				await page.getByText('There are no invoices before the trial ends.').waitFor();
			}
		},
		{
			name: 'looks through the tabs of a customer, with the mouse, the keyboard and the back button',
			async run(page) {
				await open(page, '/customers');
				await page.getByRole('link', { name: /^Millbrook Farms/ }).first().click();
				await page.getByRole('heading', { name: 'Millbrook Farms', level: 1 }).waitFor();
				await page.getByRole('tab', { name: 'Invoices' }).click();
				await page.waitForURL('**?tab=invoices');
				await page.getByRole('cell', { name: 'Overdue' }).waitFor();
				await page.getByRole('tab', { name: 'Invoices' }).press('ArrowRight');
				await page.getByRole('tab', { name: 'Contacts', selected: true }).waitFor();
				await page.getByText('Primary').waitFor();
				await page.getByRole('tab', { name: 'Overview' }).click();

				const plot = (await page.locator('[data-slot=chart]').boundingBox())!;
				await page.mouse.move(plot.x + plot.width * 0.4, plot.y + plot.height * 0.5);
				await page.mouse.move(plot.x + plot.width * 0.5, plot.y + plot.height * 0.5);
				await page.locator('.lc-tooltip-container').filter({ hasText: 'Active people' }).waitFor();
				await page.goBack();
				await page.waitForURL('**/customers');
			}
		},
		{
			name: 'edits a customer: plan, seats and the date of renewal',
			async run(page) {
				await open(page, '/customers/cus-1005');
				await page.getByRole('button', { name: 'Edit' }).click();
				const dialog = page.getByRole('dialog', { name: 'Edit customer' });
				equal(await dialog.getByRole('button', { name: 'Save changes' }).isDisabled(), true, 'nothing to save yet');

				await dialog.getByLabel('Seats').fill('0');
				await dialog.getByLabel('Seats').blur();
				await dialog.getByText('At least one seat').waitFor();
				await dialog.getByLabel('Seats').fill('80');
				await dialog.getByText('$1,280 per month').waitFor();
				await choose(page, 'Plan', 'Scale');
				await dialog.getByText('$1,920 per month').waitFor();

				await dialog.getByLabel('Renews').click();
				const calendar = page.locator('[data-calendar-root]');
				await calendar.waitFor();
				await page.getByRole('button', { name: 'Next', exact: true }).click();
				await page.getByRole('button', { name: /June 17, 2027/ }).click();
				await until(() => dialog.getByLabel('Renews').innerText(), 'Jun 17, 2027', 'the date of renewal');

				await dialog.getByRole('button', { name: 'Save changes' }).click();
				await toast(page, 'The changes are saved').waitFor();
				await dialog.waitFor({ state: 'detached' });
				await page.getByText('Scale, $1,920 per month').waitFor();
				await page.getByText('Jun 17, 2027').waitFor();

				// what is typed and not saved is gone the next time
				await page.getByRole('button', { name: 'Edit' }).click();
				equal(await dialog.getByLabel('Seats').inputValue(), '80', 'seats after saving');
				await dialog.getByLabel('Company').fill('Something else');
				await page.keyboard.press('Escape');
				await dialog.waitFor({ state: 'detached' });
				await page.getByRole('button', { name: 'Edit' }).click();
				equal(await dialog.getByLabel('Company').inputValue(), 'Copperline Studio', 'the name after cancelling');
			}
		},
		{
			name: 'writes a note',
			async run(page) {
				await open(page, '/customers/cus-1005?tab=notes');
				await page.getByRole('button', { name: 'Add note' }).click();
				await page.getByText('Write something first').waitFor();
				const text = 'Wants to try the time clock at two sites.';
				await page.getByLabel('New note').fill(text);
				await page.getByText(`${500 - text.length} characters left`).waitFor();
				await page.getByRole('button', { name: 'Add note' }).click();
				await page.getByRole('listitem').filter({ hasText: text }).getByText('Today').waitFor();
				equal(await page.getByLabel('New note').inputValue(), '', 'the field after saving');
				await page.getByRole('tab', { name: 'Notes 3' }).waitFor();
			}
		},
		{
			name: 'drags a card to another column, and it is still there after a reload',
			async run(page) {
				await open(page, '/board');
				const backlog = await cardsOf(page, 'Backlog');
				const card = page.getByRole('list', { name: 'Backlog', exact: true }).getByText('Set up single sign-on');
				const from = (await card.boundingBox())!;
				const to = (await page.getByRole('list', { name: 'Customer review', exact: true }).boundingBox())!;
				const start = { x: from.x + 90, y: from.y + 30 };
				const end = { x: to.x + 100, y: to.y + 60 };

				await page.mouse.move(start.x, start.y);
				await page.mouse.down();
				for (let i = 1; i <= 20; i++) {
					await page.mouse.move(start.x + ((end.x - start.x) * i) / 20, start.y + ((end.y - start.y) * i) / 20);
					await page.waitForTimeout(20);
				}
				await page.waitForTimeout(350);
				const saved = page.waitForResponse((response) => response.url().includes('/arrange'));
				await page.mouse.up();
				await saved;

				await until(() => cardsOf(page, 'Backlog'), backlog.filter((title) => title !== 'Set up single sign-on'), 'the backlog');
				const review = await cardsOf(page, 'Customer review');
				equal(review.includes('Set up single sign-on'), true, 'the card is in the review');
				await page.reload({ waitUntil: 'networkidle' });
				equal(await cardsOf(page, 'Customer review'), review, 'the review after a reload');
			}
		},
		{
			name: 'moves a card with the keyboard',
			async run(page) {
				await open(page, '/board');
				const before = await cardsOf(page, 'In progress');
				const card = page.getByRole('listitem', { name: new RegExp(`^${before[0]},`) });
				await card.focus();
				const focused = () => card.evaluate((element) => element === document.activeElement);
				await page.keyboard.press('Space');
				let expected = before;
				for (let i = 0; i < 2; i++) {
					// each step is saved
					const saved = page.waitForResponse((response) => response.url().includes('/arrange'));
					await page.keyboard.press('ArrowDown');
					await saved;
					expected = expected.with(i, expected[i + 1]).with(i + 1, expected[i]);
					await until(() => cardsOf(page, 'In progress'), expected, 'the order');
					await until(focused, true, 'the card still has the focus');
				}
				await page.keyboard.press('Space');
				await page.reload({ waitUntil: 'networkidle' });
				equal(await cardsOf(page, 'In progress'), expected, 'the order after a reload');
			}
		},
		{
			name: 'works on a card: opens it, ticks an item, moves it with the select',
			async run(page) {
				await open(page, '/board');
				await page.getByRole('link', { name: 'Connect payroll export' }).click();
				await page.waitForURL('**/board?task=ONB-104');
				const sheet = page.getByRole('dialog', { name: 'Connect payroll export' });
				await sheet.getByText('0 of 4').waitFor();
				await sheet.getByLabel('Agree on scope with the customer').click();
				await sheet.getByText('1 of 4').waitFor();
				await choose(page, 'Column', 'In progress');
				await toast(page, 'Moved to In progress').waitFor();
				await page.keyboard.press('Escape');
				await sheet.waitFor({ state: 'detached' });
				equal((await cardsOf(page, 'In progress'))[0], 'Connect payroll export', 'the first card in progress');
				await page.reload({ waitUntil: 'networkidle' });
				await page.getByRole('listitem', { name: /^Connect payroll export/ }).getByText('1/4').waitFor();
			}
		},
		{
			name: 'filters the board, and adds a card',
			async run(page) {
				await open(page, '/board');
				await page.getByLabel('Filter tasks').fill('payroll');
				await until(() => page.getByRole('main').locator('h3').allInnerTexts(), ['Connect payroll export'], 'cards about payroll');
				await page.getByText('Cards cannot be moved while the board is filtered.').waitFor();
				await page.getByRole('button', { name: 'Reset' }).click();
				const all = await page.getByRole('main').locator('h3').count();
				await page.getByRole('button', { name: 'Luca Moretti' }).click();
				await until(async () => (await page.getByRole('main').locator('h3').count()) < all, true, 'fewer cards for one person');
				await page.getByRole('button', { name: 'Reset' }).click();
				await until(() => page.getByRole('main').locator('h3').count(), all, 'all cards');

				await page.getByRole('button', { name: 'New task in Customer review' }).click();
				const dialog = page.getByRole('dialog', { name: 'New task' });
				await dialog.getByRole('button', { name: 'Create task' }).click();
				await dialog.getByText('Enter at least 3 characters').waitFor();
				await dialog.getByText('Pick a customer').first().waitFor();
				await rejected(page, 'title');
				equal(await dialog.getByLabel('Column').innerText(), 'Customer review', 'the column');

				await dialog.getByLabel('Title').fill('Print badges');
				await dialog.getByLabel('Customer', { exact: true }).click();
				await page.getByPlaceholder('Search…', { exact: true }).fill('osprey');
				await page.getByRole('option', { name: 'Osprey Marine', exact: true }).click();
				await choose(page, 'Priority', 'Urgent');
				await dialog.getByRole('button', { name: 'Create task' }).click();
				await toast(page, 'is on the board').waitFor();
				await dialog.waitFor({ state: 'detached' });
				equal((await cardsOf(page, 'Customer review'))[0], 'Print badges', 'the first card in the review');
			}
		},
		{
			name: 'uses the command palette',
			async run(page) {
				await open(page, '/overview');
				await page.keyboard.press('Control+k');
				const palette = page.getByRole('dialog', { name: 'Search and commands' });
				const input = palette.getByPlaceholder('Search customers, tasks and commands…');
				await input.waitFor();

				/** Types something, and presses Enter when what it is about to choose is this */
				const choose_with_enter = async (text: string, option: string) => {
					const answered = page.waitForResponse((response) => response.url().includes('/api/search?q='));
					await input.fill(text);
					await answered;
					await palette.getByRole('option', { name: option, selected: true }).waitFor();
					await page.keyboard.press('Enter');
				};

				await input.fill('yarrow health w');
				await palette.getByRole('option', { name: /Yarrow Health/ }).waitFor({ state: 'detached' });
				await palette.getByText('Nothing found for “yarrow health w”.').waitFor();
				await input.fill('yarrow');
				await palette.getByRole('option', { name: /^Yarrow Health Group/ }).click();
				await page.getByRole('heading', { name: 'Yarrow Health Group', level: 1 }).waitFor();

				await page.keyboard.press('Meta+k');
				await choose_with_enter('onboard', 'Onboarding');
				await page.waitForURL('**/board');

				await page.getByRole('button', { name: 'Search and commands' }).click();
				await choose_with_enter('new cust', 'New customer');
				await page.getByRole('dialog', { name: 'New customer' }).waitFor();
				await page.keyboard.press('Escape');

				await page.keyboard.press('Control+k');
				await choose_with_enter('dark', 'Switch between light and dark');
				await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
			}
		},
		{
			name: 'changes the theme, which is kept',
			async run(page) {
				await open(page, '/settings/appearance');
				const dark = () => page.evaluate(() => document.documentElement.classList.contains('dark'));
				equal(await dark(), false, 'dark at first');
				await page.getByRole('button', { name: 'Theme' }).click();
				await page.getByRole('menuitemradio', { name: 'Dark' }).click();
				await until(dark, true, 'dark after the menu');
				await page.getByRole('radio', { name: 'Dark', checked: true }).waitFor();
				await page.reload({ waitUntil: 'networkidle' });
				equal(await dark(), true, 'dark after a reload');
				await page.getByRole('radio', { name: 'Light' }).click();
				await until(dark, false, 'dark after the settings');
			}
		},
		{
			name: 'collapses the sidebar, which is kept, and has it as a sheet on a phone',
			async run(page) {
				await open(page, '/customers');
				const sidebar = page.locator('[data-slot=sidebar]');
				equal(await sidebar.getAttribute('data-state'), 'expanded', 'the sidebar at first');
				await page.getByRole('button', { name: 'Toggle Sidebar' }).first().click();
				await until(() => sidebar.getAttribute('data-state'), 'collapsed', 'the sidebar after the button');
				await page.getByRole('link', { name: 'Overview' }).hover();
				await page.locator('[data-slot=tooltip-content]').filter({ hasText: 'Overview' }).waitFor();
				await page.reload({ waitUntil: 'networkidle' });
				equal(await sidebar.getAttribute('data-state'), 'collapsed', 'the sidebar after a reload');
				await page.keyboard.press('Control+b');
				await until(() => sidebar.getAttribute('data-state'), 'expanded', 'the sidebar after the shortcut');

				await page.setViewportSize({ width: 390, height: 844 });
				await page.getByRole('button', { name: 'Toggle Sidebar' }).first().click();
				await page.getByRole('dialog').getByRole('link', { name: 'Onboarding' }).click();
				await page.waitForURL('**/board');
				await page.getByRole('dialog').waitFor({ state: 'detached' });
			}
		},
		{
			name: 'reads the notifications',
			async run(page) {
				await open(page, '/overview');
				await page.getByRole('button', { name: 'Notifications, 3 unread' }).click();
				await page.getByRole('link', { name: /^Ready for review/ }).click();
				await page.waitForURL('**/board');
				await page.getByRole('button', { name: 'Notifications, 2 unread' }).click();
				await page.getByRole('button', { name: 'Mark all as read' }).click();
				await page.getByRole('button', { name: 'Notifications', exact: true }).waitFor();
				await page.getByRole('button', { name: 'Mark all as read' }).waitFor({ state: 'detached' });
			}
		},
		{
			name: 'changes the workspace: every kind of field, and an error of the server',
			async run(page) {
				await open(page, '/settings/workspace');
				await page.getByLabel('Address').fill('No Spaces');
				await page.getByLabel('Support email').fill('nobody');
				// the errors turn up when a field is left, and push down the button
				await page.getByLabel('Support email').blur();
				await page.getByText('Use 3 to 30 lowercase letters, digits and dashes').waitFor();
				await page.getByText('Enter a valid email address').waitFor();
				await page.getByRole('button', { name: 'Save workspace' }).click();
				await rejected(page, 'supportEmail');

				await page.getByLabel('Support email').fill('help@cadence.example');
				await page.getByLabel('Address').fill('admin');
				await page.getByRole('button', { name: 'Save workspace' }).click();
				await page.getByText('This address is taken').waitFor();
				await rejected(page, 'slug');

				await page.getByLabel('Address').fill('cadence-hq');
				await choose(page, 'Currency', 'Euro');
				await page.getByRole('radio', { name: 'Sunday' }).click();
				await page.getByRole('switch', { name: 'Share usage figures' }).click();
				await page.getByRole('button', { name: 'Save workspace' }).click();
				await toast(page, 'The workspace is saved').waitFor();

				await page.reload({ waitUntil: 'networkidle' });
				equal(await page.getByLabel('Address').inputValue(), 'cadence-hq', 'the address');
				equal(await page.getByLabel('Currency').innerText(), 'Euro', 'the currency');
				equal(await page.getByRole('radio', { name: 'Sunday' }).getAttribute('aria-checked'), 'true', 'Sunday');
				equal(await page.getByRole('switch', { name: 'Share usage figures' }).getAttribute('aria-checked'), 'false', 'the switch');
			}
		},
		{
			name: 'has to type the name of the workspace to delete it',
			async run(page) {
				await open(page, '/settings/workspace');
				await page.getByRole('button', { name: 'Delete Cadence…' }).click();
				const dialog = page.getByRole('alertdialog');
				const confirm = dialog.getByRole('button', { name: 'Delete' });
				equal(await confirm.isDisabled(), true, 'the button is disabled at first');
				await dialog.getByLabel(/^Type/).fill('Cadence');
				await confirm.click();
				await toast(page, 'The workspace is still here').waitFor();
			}
		},
		{
			name: 'changes the profile, and is asked before losing changes',
			async run(page) {
				await open(page, '/settings/profile');
				await page.getByLabel('About you').fill('x'.repeat(161));
				await page.getByRole('button', { name: 'Save profile' }).click();
				await page.getByText('Keep it under 160 characters').waitFor();
				await rejected(page, 'bio');
				await page.getByLabel('About you').fill('In the office on Tuesdays.');

				let question = '';
				page.once('dialog', (dialog) => ((question = dialog.message()), dialog.dismiss()));
				await page.getByRole('link', { name: 'Members' }).click();
				await until(async () => question, 'The changes are not saved. Leave the page anyway?', 'the question');
				equal(new URL(page.url()).pathname, '/settings/profile', 'still on the page');

				await page.getByLabel('Time zone').click();
				await page.getByPlaceholder('Search…', { exact: true }).fill('lisb');
				await page.keyboard.press('Enter');
				await until(() => page.getByLabel('Time zone').innerText(), 'Lisbon', 'the time zone');
				await page.getByRole('button', { name: 'Save profile' }).click();
				await toast(page, 'Your profile is saved').waitFor();
				await page.getByRole('link', { name: 'Members' }).click();
				await page.waitForURL('**/settings/members');
			}
		},
		{
			name: 'changes the notifications',
			async run(page) {
				await open(page, '/settings/notifications');
				await page.getByRole('switch', { name: 'A task is assigned to you' }).click();
				await page.getByText('Once a week').click();
				await page.getByRole('button', { name: 'Save notifications' }).click();
				await toast(page, 'Your notifications are saved').waitFor();
				await page.reload({ waitUntil: 'networkidle' });
				equal(await page.getByRole('switch', { name: 'A task is assigned to you' }).getAttribute('aria-checked'), 'true', 'the switch');
				equal(await page.getByRole('radio', { name: /Once a week/ }).getAttribute('aria-checked'), 'true', 'the digest');
			}
		},
		{
			name: 'invites, promotes and removes a member',
			async run(page) {
				await open(page, '/settings/members');
				await page.getByRole('button', { name: 'Invite somebody' }).click();
				const dialog = page.getByRole('dialog', { name: 'Invite somebody' });
				await dialog.getByLabel('Email').fill('hana@cadence.example');
				await dialog.getByRole('button', { name: 'Send invitation' }).click();
				await dialog.getByText('This person is a member already').waitFor();
				await rejected(page, 'email');
				await dialog.getByLabel('Email').fill('noah.berg@cadence.example');
				await dialog.getByLabel('Role').click();
				await page.getByRole('option', { name: 'Viewer' }).click();
				await dialog.getByText('Sees everything, changes nothing').waitFor();
				await dialog.getByRole('button', { name: 'Send invitation' }).click();
				await toast(page, 'noah.berg@cadence.example is invited').waitFor();
				await dialog.waitFor({ state: 'detached' });

				await choose(page, 'Role of Noah Berg', /^Admin/);
				await toast(page, 'Noah Berg is now admin').waitFor();
				await page.getByRole('button', { name: 'Remove Noah Berg' }).click();
				await page.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click();
				await toast(page, 'Noah Berg is no longer a member').waitFor();
				await page.getByRole('listitem').filter({ hasText: 'noah.berg@cadence.example · ' }).waitFor({ state: 'detached' });
			}
		},
		{
			name: 'gets a page of its own for a customer that is not there',
			async run(page) {
				await open(page, '/customers/cus-9999');
				await page.getByText('There is no such customer').waitFor();
				await page.getByRole('link', { name: 'See all customers' }).click();
				await page.getByRole('heading', { name: 'Customers', level: 1 }).waitFor();
			}
		}
	]
} satisfies Site;
