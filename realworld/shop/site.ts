import assert from 'node:assert/strict';
import type { Locator, Page } from 'playwright';
import type { Site } from '../run.ts';

/** The server renders the page first. A click before it is hydrated would do nothing, or less */
async function open(page: Page, path: string) {
	const response = await page.goto(path, { waitUntil: 'networkidle' });
	return response!;
}

const drawer = (page: Page) => page.getByRole('dialog', { name: /Your cart/ });
const cart_button = (page: Page) => page.getByRole('button', { name: /^Cart, / });
const toast = (page: Page, text: string) => page.getByRole('status').getByRole('group').filter({ hasText: text });

async function text_is(locator: Locator, expected: string) {
	await locator.filter({ hasText: expected }).waitFor();
	assert.equal((await locator.innerText()).trim(), expected);
}

async function count_is(locator: Locator, expected: number) {
	const deadline = Date.now() + 5000;
	while ((await locator.count()) !== expected) {
		if (Date.now() > deadline) assert.equal(await locator.count(), expected, String(locator));
		await new Promise((resolve) => setTimeout(resolve, 25));
	}
}

async function eventually(check: () => Promise<unknown>) {
	const deadline = Date.now() + 5000;
	for (;;) {
		try {
			return await check();
		} catch (error) {
			if (Date.now() > deadline) throw error;
			await new Promise((resolve) => setTimeout(resolve, 25));
		}
	}
}

/** Clicks the label around a radio button or checkbox that is hidden behind a swatch or a box */
const pick = (input: Locator) => input.locator('xpath=..').click();

/** Puts a product in the cart, on its page, and leaves the drawer open */
async function buy(page: Page, slug: string, { colour, size, quantity = 1 }: { colour?: string; size?: string; quantity?: number } = {}) {
	await open(page, `/product/${slug}`);
	if (colour) await pick(page.getByRole('group', { name: /^Colour/ }).getByRole('radio', { name: colour }));
	if (size) await pick(page.getByRole('group', { name: 'Size' }).getByRole('radio', { name: size, exact: true }));
	for (let i = 1; i < quantity; i++) await page.locator('#buy').getByRole('button', { name: 'Increase quantity' }).click();
	await page.locator('#buy').getByRole('button', { name: 'Add to cart' }).click();
	await drawer(page).waitFor();
}

async function fill_cart(page: Page) {
	await buy(page, 'rondane-shell', { colour: 'Fjord', size: 'L' });
	await buy(page, 'fell-beanie', { quantity: 2 });
	await buy(page, 'roros-crew', { colour: 'Berry', size: 'M' });
}

async function fill_details(page: Page) {
	await page.getByLabel('Email', { exact: true }).fill('kari@example.com');
	await page.getByLabel('Country').selectOption({ label: 'Norway' });
	await page.getByLabel('First name').fill('Kari');
	await page.getByLabel('Last name').fill('Nordmann');
	await page.getByLabel('Street and number').fill('Storgata 12');
	await page.getByLabel('Postcode').fill('2609');
	await page.getByLabel('City').fill('Lillehammer');
}

export default {
	title: 'Tind, an outdoor clothing shop',
	description:
		'An online shop with 42 products: server-rendered, filters in the URL, a cart in a drawer, a wishlist, reviews and a checkout in steps. Tailwind CSS 4, Lucide icons, Embla Carousel, Zod on the server.',
	port: 4302,
	documented: [
		{
			why: 'an input with a spread keeps the `value` attribute that the server rendered',
			pattern: /(?<=<input\b[^>]*) value="[^"]*"/g
		}
	],
	pages: [
		{ label: 'Home', path: '/' },
		{ label: 'Category', path: '/shop/jackets' },
		{ label: 'Product', path: '/product/rondane-shell' },
		{ label: 'Search results', path: '/search?q=wool' },
		{ label: 'Cart', path: '/cart', before: fill_cart },
		{ label: 'Checkout', path: '/checkout/details', before: fill_cart }
	],
	flows: [
		{
			name: 'home: tabs, colours on a card, and on to a product',
			async run(page) {
				await open(page, '/');
				const featured = page.getByRole('tabpanel');
				await featured.getByRole('link', { name: 'Rondane 3L Shell' }).waitFor();
				await count_is(featured.getByRole('article'), 8);

				await page.getByRole('tab', { name: 'New in' }).click();
				await featured.getByRole('link', { name: 'Femund Raincoat' }).waitFor();
				await count_is(featured.getByRole('link', { name: 'Rondane 3L Shell' }), 0);

				const card = featured.getByRole('article').filter({ hasText: 'Femund Raincoat' });
				await card.getByRole('button', { name: 'Spruce' }).click();
				await card.getByAltText('Femund Raincoat in spruce').waitFor();
				await card.getByRole('link', { name: 'Femund Raincoat' }).click();
				await page.waitForURL('**/product/femund-raincoat?colour=spruce');
				await page.getByRole('heading', { level: 1, name: 'Femund Raincoat' }).waitFor();
				assert.equal(await page.getByRole('radio', { name: 'Spruce' }).isChecked(), true);
				assert.equal(await page.title(), 'Femund Raincoat – Tind');
			}
		},
		{
			name: 'category: filters, chips and an empty result, all in the URL',
			async run(page) {
				await open(page, '/shop/jackets');
				const products = page.getByRole('main').getByRole('article');
				const filters = page.getByRole('complementary', { name: 'Filters' });
				await page.getByText('11 products', { exact: true }).waitFor();
				await count_is(products, 9);

				await pick(filters.getByRole('checkbox', { name: /Clay/ }));
				await page.waitForURL('**/shop/jackets?colour=clay');
				await page.getByText('3 products', { exact: true }).waitFor();
				await count_is(products, 3);

				await pick(filters.getByRole('checkbox', { name: /Spruce/ }));
				await page.waitForURL('**/shop/jackets?colour=clay&colour=spruce');
				await count_is(products, 6);

				await pick(filters.getByRole('checkbox', { name: 'S', exact: true }));
				await page.waitForURL('**&size=S');
				// the clay shell is sold out in S
				await count_is(products.filter({ hasText: 'Rondane 3L Shell' }), 0);

				const chips = page.getByRole('list', { name: 'Active filters' });
				await count_is(chips.getByRole('button', { name: /^Remove filter/ }), 3);
				await chips.getByRole('button', { name: 'Remove filter Size S' }).click();
				await page.waitForURL('**/shop/jackets?colour=clay&colour=spruce');
				await count_is(chips.getByRole('button', { name: /^Remove filter/ }), 2);
				assert.equal(await filters.getByRole('checkbox', { name: 'S', exact: true }).isChecked(), false);

				await chips.getByRole('button', { name: 'Clear all' }).click();
				await page.waitForURL('**/shop/jackets');
				await count_is(chips, 0);
				await count_is(products, 9);
				assert.equal(await filters.getByRole('checkbox', { name: /Clay/ }).isChecked(), false);

				// the same from the server
				await open(page, '/shop/jackets?colour=heather&min=300');
				await page.getByText('Nothing fits all of these filters').waitFor();
				await page.getByRole('button', { name: 'Clear filters' }).click();
				await count_is(products, 9);
			}
		},
		{
			name: 'category: price range',
			async run(page) {
				await open(page, '/shop/jackets');
				const filters = page.getByRole('complementary', { name: 'Filters' });
				const low = filters.getByRole('slider', { name: 'Lowest price' });
				const high = filters.getByRole('slider', { name: 'Highest price' });
				assert.equal(await low.inputValue(), '90');
				assert.equal(await high.inputValue(), '450');

				await low.fill('300');
				await page.waitForURL('**/shop/jackets?min=300');
				await page.getByText('3 products', { exact: true }).waitFor();
				await page.getByRole('button', { name: 'Remove filter €300 – €450' }).waitFor();

				await high.fill('400');
				await page.waitForURL('**/shop/jackets?min=300&max=400');
				await page.getByText('2 products', { exact: true }).waitFor();

				await page.getByRole('button', { name: 'Remove filter €300 – €400' }).click();
				await page.waitForURL('**/shop/jackets');
				await eventually(async () => assert.equal(await low.inputValue(), '90'));
				await eventually(async () => assert.equal(await high.inputValue(), '450'));
			}
		},
		{
			name: 'category: a handle of the price range stops at the other one',
			async run(page) {
				await open(page, '/shop/jackets?min=300&max=400');
				const low = page.getByRole('complementary', { name: 'Filters' }).getByRole('slider', { name: 'Lowest price' });
				await low.focus();
				for (let i = 0; i < 14; i++) await page.keyboard.press('ArrowRight');
				await page.waitForURL('**/shop/jackets?min=390&max=400');
				await eventually(async () => assert.equal(await low.inputValue(), '390'));
			}
		},
		{
			name: 'category: sorting, pages, and back',
			async run(page) {
				await open(page, '/shop/jackets');
				const names = page.getByRole('main').getByRole('article').getByRole('heading');
				await page.getByLabel('Sort by').selectOption({ label: 'Price, low to high' });
				await page.waitForURL('**/shop/jackets?sort=price-asc');
				await names.first().filter({ hasText: 'Hardanger Fleece Vest' }).waitFor();

				await page.getByRole('link', { name: 'Page 2' }).click();
				await page.waitForURL('**/shop/jackets?sort=price-asc&page=2');
				await count_is(names, 2);
				await names.last().filter({ hasText: 'Femund Parka' }).waitFor();
				await page.getByRole('link', { name: 'Page 2', exact: true }).and(page.locator('[aria-current=page]')).waitFor();
				await count_is(page.getByRole('link', { name: 'Next page' }), 0);

				await page.goBack();
				await count_is(names, 9);
				assert.equal(await page.getByLabel('Sort by').inputValue(), 'price-asc');

				// another category, with its own filters
				await page.getByRole('navigation', { name: 'Categories' }).getByRole('link', { name: 'Bags' }).click();
				await page.getByRole('heading', { level: 1, name: 'Bags' }).waitFor();
				await count_is(names, 6);
				assert.equal(await page.getByLabel('Sort by').inputValue(), 'featured');
				await page.getByRole('complementary', { name: 'Filters' }).getByRole('checkbox', { name: '28 L' }).waitFor({ state: 'attached' });
			}
		},
		{
			name: 'product: variants change the price and what is in stock',
			async run(page) {
				await open(page, '/product/glomma-daypack');
				const price = page.getByTestId('price');
				await text_is(price, 'from €119');
				await page.getByText('Choose a size to see what is in stock').waitFor();

				await pick(page.getByRole('radio', { name: '28 L' }));
				await text_is(price, '€149');
				await pick(page.getByRole('radio', { name: '20 L' }));
				await text_is(price, '€119');

				await pick(page.getByRole('radio', { name: 'Ochre' }));
				await page.waitForURL('**/product/glomma-daypack?colour=ochre');
				await page.getByAltText('Glomma Daypack in ochre, from the front').waitFor();
				assert.equal(await page.getByRole('radio', { name: '28 L' }).isDisabled(), true);

				// the last three
				await open(page, '/product/rondane-shell');
				await pick(page.getByRole('radio', { name: 'M', exact: true }));
				await page.getByText('Only 3 left').waitFor();
				const more = page.locator('#buy').getByRole('button', { name: 'Increase quantity' });
				await more.click();
				await more.click();
				assert.equal(await more.isDisabled(), true);
				await text_is(page.locator('#buy output'), '3');
				// a sale
				await open(page, '/product/sylan-down-vest');
				await page.getByTestId('price').getByText('€165').waitFor();
				await page.getByTestId('price').getByText('€219').waitFor();
			}
		},
		{
			name: 'product: gallery, enlarged picture, size guide and accordion',
			async run(page) {
				await open(page, '/product/alvdal-fisherman');
				const thumbnails = page.getByRole('list', { name: 'Pictures of Alvdal Fisherman' }).getByRole('button');
				await count_is(thumbnails, 3);
				await thumbnails.nth(2).click();
				await thumbnails.nth(2).and(page.locator('[aria-current=true]')).waitFor();
				await page.getByRole('button', { name: 'Next picture' }).click();
				await thumbnails.nth(0).and(page.locator('[aria-current=true]')).waitFor();
				await page.getByRole('button', { name: 'Next picture' }).click();
				await thumbnails.nth(1).and(page.locator('[aria-current=true]')).waitFor();

				const enlarge = page.getByRole('button', { name: 'Enlarge picture' });
				await enlarge.click();
				const large = page.getByRole('dialog', { name: 'Alvdal Fisherman' });
				await large.getByAltText('Alvdal Fisherman in spruce, from the back').waitFor();
				await page.keyboard.press('Escape');
				await large.waitFor({ state: 'detached' });
				assert.equal(await enlarge.evaluate((node) => node === document.activeElement), true);

				await page.getByRole('button', { name: 'Size guide' }).click();
				const guide = page.getByRole('dialog', { name: 'Size guide' });
				await guide.getByRole('row', { name: /^M / }).filter({ hasText: '96–102' }).waitFor();
				await pick(guide.getByRole('radio', { name: 'in' }));
				await guide.getByRole('row', { name: /^M / }).filter({ hasText: '38–40' }).waitFor();
				await guide.getByRole('button', { name: 'Close' }).click();
				await guide.waitFor({ state: 'detached' });

				const material = page.getByRole('button', { name: 'Material and care' });
				await count_is(page.getByText('100% new wool'), 0);
				await material.click();
				await page.getByText('100% new wool').waitFor();
				assert.equal(await material.getAttribute('aria-expanded'), 'true');
				await material.click();
				await count_is(page.getByText('100% new wool'), 0);
			}
		},
		{
			name: 'product: reviews are sorted, checked and added',
			async run(page) {
				await open(page, '/product/hardanger-fleece');
				const reviews = page.getByRole('region', { name: 'Reviews' });
				const items = reviews.getByRole('article');
				await count_is(items, 4);
				const all = reviews.getByRole('button', { name: /^Show all \d+ reviews$/ });
				const total = Number((await all.innerText()).match(/\d+/)![0]);
				await all.click();
				await count_is(items, total);
				await reviews.getByRole('button', { name: 'Show fewer' }).click();
				await count_is(items, 4);

				const stars = async () =>
					Promise.all((await items.getByRole('img').all()).map(async (item) => parseInt((await item.getAttribute('aria-label'))!)));
				await reviews.getByLabel('Sort by').selectOption('lowest');
				await eventually(async () => {
					const values = await stars();
					assert.deepEqual(values, values.toSorted());
				});
				await reviews.getByLabel('Sort by').selectOption('newest');

				await reviews.getByRole('button', { name: 'Write a review' }).click();
				await reviews.getByLabel('Your review').fill('Too short');
				await reviews.getByText('9 / 600').waitFor();
				await reviews.getByRole('button', { name: 'Post review' }).click();
				await reviews.getByText('Choose a number of stars').waitFor();
				await reviews.getByText('Enter a name').waitFor();
				await reviews.getByText('at least 20 characters').waitFor();
				// what was typed is still there
				assert.equal(await reviews.getByLabel('Your review').inputValue(), 'Too short');

				await pick(reviews.getByRole('radio', { name: '4 stars' }));
				await reviews.getByText('Very good', { exact: true }).waitFor();
				await reviews.getByLabel('Name', { exact: true }).fill('Playwright');
				await reviews.getByLabel('Title').fill('Clicks nicely');
				await reviews.getByLabel('Your review').fill('Wore it in a headless browser for a week, and it kept me warm.');
				await reviews.getByRole('button', { name: 'Post review' }).click();
				await toast(page, 'Thank you, your review is online').waitFor();
				await items.first().filter({ hasText: 'Clicks nicely' }).waitFor();
				await items.first().getByText('1 December 2026').waitFor();
				await count_is(reviews.getByRole('button', { name: 'Post review' }), 0);
				await reviews.getByText(`${total + 1} reviews`, { exact: true }).waitFor();
			}
		},
		{
			name: 'product: another one from the related products starts over',
			async run(page) {
				await open(page, '/product/rondane-shell?colour=ink');
				await pick(page.getByRole('radio', { name: 'L', exact: true }));
				await page.getByRole('region', { name: 'You may also like' }).getByRole('link', { name: 'Sylan Down Jacket' }).click();
				await page.getByRole('heading', { level: 1, name: 'Sylan Down Jacket' }).waitFor();
				assert.equal(await page.getByRole('radio', { name: 'Spruce' }).isChecked(), true);
				assert.equal(await page.getByRole('radio', { name: 'L', exact: true }).isChecked(), false);
				await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Jackets' }).click();
				await page.getByRole('heading', { level: 1, name: 'Jackets' }).waitFor();
			}
		},
		{
			name: 'search: suggestions with the keyboard and the mouse',
			async run(page) {
				await open(page, '/');
				await page.keyboard.press('/');
				const box = page.getByRole('combobox', { name: 'Search products' }).first();
				assert.equal(await box.evaluate((node) => node === document.activeElement), true);

				await box.pressSequentially('ro', { delay: 20 });
				const options = page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option');
				await options.filter({ hasText: 'Rondane 3L Shell' }).waitFor();
				await count_is(options, 5);
				// at once: suggestions for a part of it, and then for all of it, would undo the arrow keys
				await box.fill('roros');
				await options.nth(0).filter({ hasText: 'Røros Crew' }).waitFor();
				await options.nth(1).filter({ hasText: 'Røros Cardigan' }).waitFor();

				await page.keyboard.press('ArrowDown');
				await page.keyboard.press('ArrowDown');
				await options.nth(1).and(page.locator('[aria-selected=true]')).waitFor();
				await page.keyboard.press('ArrowUp');
				await options.nth(0).and(page.locator('[aria-selected=true]')).waitFor();
				await page.keyboard.press('Enter');
				await page.waitForURL('**/product/roros-crew');
				await page.getByRole('heading', { level: 1, name: 'Røros Crew' }).waitFor();
				assert.equal(await box.inputValue(), '');
				await count_is(options, 0);

				await box.fill('knit');
				await options.filter({ hasText: 'in categories' }).waitFor();
				await page.keyboard.press('Escape');
				await count_is(options, 0);
				await box.fill('zzz');
				await page.getByText('Nothing found for “zzz”.').waitFor();
				await page.getByRole('button', { name: 'Clear search' }).first().click();
				assert.equal(await box.inputValue(), '');

				await box.fill('fleece');
				await text_is(options.first().locator('mark'), 'Fleece');
				await options.filter({ hasText: 'Hardanger Fleece Vest' }).click();
				await page.waitForURL('**/product/hardanger-fleece-vest');
			}
		},
		{
			name: 'search: results, and none',
			async run(page) {
				await open(page, '/');
				const box = page.getByRole('combobox', { name: 'Search products' }).first();
				await box.fill('merino');
				await page.getByRole('button', { name: 'See all results for “merino”' }).click();
				await page.waitForURL('**/search?q=merino');
				await page.getByRole('heading', { name: 'Results for “merino”' }).waitFor();
				await page.getByRole('main').getByRole('link', { name: 'Lom Merino Tee' }).waitFor();
				assert.equal(await box.inputValue(), 'merino');

				await box.fill('surfboard');
				await page.keyboard.press('Enter');
				await page.getByRole('heading', { name: 'Nothing found for “surfboard”' }).waitFor();
				await count_is(page.getByRole('main').getByRole('article'), 4);
			}
		},
		{
			name: 'cart: add, change, remove, undo, and still there after a reload',
			async run(page) {
				await open(page, '/product/roros-crew');
				await page.locator('#buy').getByRole('button', { name: 'Add to cart' }).click();
				await page.getByRole('alert').getByText('Choose a size first').waitFor();
				await pick(page.getByRole('radio', { name: 'L', exact: true }));
				await count_is(page.getByText('Choose a size first'), 0);
				await page.locator('#buy').getByRole('button', { name: 'Add to cart' }).click();

				const dialog = drawer(page);
				await dialog.getByText('Oat, L').waitFor();
				await text_is(dialog.getByTestId('total'), '€155.90');
				await dialog.getByText('€1 to go for free delivery').waitFor();
				assert.equal(await dialog.evaluate((node) => node.contains(document.activeElement)), true);

				await dialog.getByRole('button', { name: 'Increase quantity' }).click();
				await text_is(dialog.getByTestId('total'), '€298');
				await dialog.getByText('Your order is delivered for free').waitFor();
				await page.keyboard.press('Escape');
				await dialog.waitFor({ state: 'detached' });
				await page.getByRole('button', { name: 'Cart, 2 items' }).waitFor();

				await buy(page, 'fell-beanie', { colour: 'Ink' });
				await buy(page, 'nidelva-tote');
				const rows = dialog.getByRole('list', { name: 'Products in your cart' }).getByRole('listitem');
				await count_is(rows, 3);
				await dialog.getByRole('button', { name: 'Remove Fell Beanie' }).click();
				await count_is(rows, 2);
				await text_is(dialog.getByTestId('total'), '€357');
				await toast(page, 'Fell Beanie removed').getByRole('button', { name: 'Undo' }).click();
				await count_is(rows, 3);
				// where it was
				await rows.nth(1).filter({ hasText: 'Fell Beanie' }).waitFor();
				await count_is(toast(page, 'Fell Beanie removed'), 0);

				await page.reload({ waitUntil: 'networkidle' });
				await page.getByRole('button', { name: 'Cart, 4 items' }).click();
				await count_is(rows, 3);
				await text_is(dialog.getByTestId('total'), '€392');

				for (const name of ['Røros Crew', 'Fell Beanie', 'Nidelva Tote']) await dialog.getByRole('button', { name: `Remove ${name}` }).click();
				await dialog.getByText('Nothing in here yet').waitFor();
				await page.getByRole('button', { name: 'Cart, 0 items' }).waitFor();
				await page.reload();
				await page.getByRole('button', { name: 'Cart, 0 items' }).waitFor();
			}
		},
		{
			name: 'cart: no more than there is in stock',
			async run(page) {
				await buy(page, 'rondane-shell', { colour: 'Clay', size: 'M', quantity: 2 });
				await page.keyboard.press('Escape');
				await drawer(page).waitFor({ state: 'detached' });
				await page.locator('#buy').getByRole('button', { name: 'Increase quantity' }).click();
				await page.locator('#buy').getByRole('button', { name: 'Add to cart' }).click();
				await toast(page, 'That is all we can send you: 3 pieces').waitFor();
				await drawer(page).getByText('These are the last ones').waitFor();
				assert.equal(await drawer(page).getByRole('button', { name: 'Increase quantity' }).isDisabled(), true);
				await toast(page, 'That is all').getByRole('button', { name: 'Dismiss' }).click();
				await count_is(toast(page, 'That is all'), 0);
			}
		},
		{
			name: 'cart: discount codes, in the drawer and on the page',
			async run(page) {
				await buy(page, 'otta-overshirt', { size: 'M' });
				const dialog = drawer(page);
				await text_is(dialog.getByTestId('total'), '€135.90');
				await dialog.getByRole('button', { name: 'Have a discount code?' }).click();
				await dialog.getByLabel('Discount code').fill('nope');
				await dialog.getByRole('button', { name: 'Apply' }).click();
				await dialog.getByText('We do not know the code NOPE').waitFor();
				await dialog.getByLabel('Discount code').fill('winter15');
				await dialog.getByRole('button', { name: 'Apply' }).click();
				await dialog.getByText('15% off everything').waitFor();
				await text_is(dialog.getByTestId('total'), '€116.55');

				await dialog.getByRole('link', { name: 'View cart' }).click();
				await page.waitForURL('**/cart');
				await dialog.waitFor({ state: 'detached' });
				const total = page.getByRole('main').getByTestId('total');
				await text_is(total, '€116.55');
				await page.reload({ waitUntil: 'networkidle' });
				await text_is(total, '€116.55');
				await page.getByRole('main').getByRole('button', { name: 'Remove discount code' }).click();
				await text_is(total, '€135.90');

				await page.getByRole('button', { name: 'Have a discount code?' }).click();
				await page.getByLabel('Discount code').fill('FREESHIP');
				await page.keyboard.press('Enter');
				await text_is(total, '€129');

				await page.getByRole('main').getByRole('button', { name: 'Remove Otta Overshirt' }).click();
				await page.getByText('Your cart is empty').waitFor();
				await toast(page, 'Otta Overshirt removed').getByRole('button', { name: 'Undo' }).click();
				await text_is(total, '€129');
			}
		},
		{
			name: 'wishlist: from a card and a product, and its page',
			async run(page) {
				await open(page, '/shop/accessories');
				await page.getByRole('button', { name: 'Trail Cap on the wishlist' }).click();
				await toast(page, 'Trail Cap is on your wishlist').waitFor();
				await page.getByRole('button', { name: 'Birch Scarf on the wishlist' }).click();
				await page.getByRole('link', { name: 'Wishlist, 2 products' }).waitFor();
				await page.getByRole('main').getByRole('link', { name: 'Frost Mittens' }).click();
				await page.getByRole('button', { name: 'Save to wishlist' }).click();
				await page.getByRole('button', { name: 'Remove from wishlist' }).waitFor();

				await page.getByRole('link', { name: 'Wishlist, 3 products' }).click();
				await page.getByRole('heading', { level: 1, name: 'Wishlist' }).waitFor();
				const cards = page.getByRole('main').getByRole('article');
				await count_is(cards, 3);
				await page.getByRole('button', { name: 'Birch Scarf on the wishlist' }).click();
				await count_is(cards, 2);
				await toast(page, 'Birch Scarf is off your wishlist').getByRole('button', { name: 'Undo' }).click();
				await count_is(cards, 3);

				await page.reload({ waitUntil: 'networkidle' });
				await count_is(cards, 3);
				for (const name of ['Trail Cap', 'Birch Scarf', 'Frost Mittens']) await page.getByRole('button', { name: `${name} on the wishlist` }).click();
				await page.getByText('Nothing saved yet').waitFor();
				await count_is(page.getByRole('link', { name: 'Wishlist, 0 products' }), 1);
			}
		},
		{
			name: 'checkout: from the cart to the confirmation, with mistakes on the way',
			async run(page) {
				await fill_cart(page);
				await drawer(page).getByRole('link', { name: 'Check out' }).click();
				await page.waitForURL('**/checkout/details');
				const total = page.getByRole('complementary', { name: 'Your order' }).getByTestId('total');
				await text_is(total, '€618');

				// nothing filled in
				await page.getByRole('button', { name: 'Continue to delivery' }).click();
				await page.getByText('Enter an email address').waitFor();
				await page.getByText('Enter your first name').waitFor();
				await eventually(async () => assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('name')), 'email'));

				await fill_details(page);
				await page.getByLabel('Send me new products').check();
				await page.getByLabel('Postcode').fill('26');
				await page.getByRole('button', { name: 'Continue to delivery' }).click();
				await page.getByText('Postcodes in Norway look like 0150').waitFor();
				await count_is(page.getByText('Enter your first name'), 0);
				assert.equal(await page.getByLabel('First name').inputValue(), 'Kari');
				assert.equal(await page.getByLabel('Country').inputValue(), 'NO');
				assert.equal(await page.getByLabel('Send me new products').isChecked(), true);
				await page.getByLabel('Postcode').fill('2609');
				await page.getByRole('button', { name: 'Continue to delivery' }).click();

				await page.waitForURL('**/checkout/delivery');
				await page.getByText('Storgata 12, 2609 Lillehammer, Norway').waitFor();
				assert.equal(await page.getByRole('radio', { name: /^Standard/ }).isChecked(), true);
				await page.getByRole('radio', { name: /^Express/ }).check();
				await page.getByLabel('Add a note for the courier').check();
				await page.getByRole('textbox', { name: 'Note for the courier' }).fill('Beware of the cat');
				await page.getByRole('button', { name: 'Continue to payment' }).click();

				await page.waitForURL('**/checkout/payment');
				await text_is(total, '€634.90');
				// a step back, where everything is as it was
				await page.getByRole('link', { name: 'Change delivery' }).click();
				await page.waitForURL('**/checkout/delivery');
				assert.equal(await page.getByRole('radio', { name: /^Express/ }).isChecked(), true);
				assert.equal(await page.getByRole('textbox', { name: 'Note for the courier' }).inputValue(), 'Beware of the cat');
				await page.getByRole('navigation', { name: 'Checkout' }).getByRole('link', { name: 'Your details' }).click();
				await page.waitForURL('**/checkout/details');
				assert.equal(await page.getByLabel('City').inputValue(), 'Lillehammer');
				await page.getByRole('button', { name: 'Continue to delivery' }).click();
				await page.getByRole('button', { name: 'Continue to payment' }).click();
				await page.waitForURL('**/checkout/payment');

				await page.getByRole('button', { name: 'Pay €634.90' }).click();
				await page.getByText('Enter the full card number').waitFor();
				await page.getByText('Accept the terms to place your order').waitFor();

				// the card fields format what is typed
				const number = page.getByLabel('Card number');
				await number.pressSequentially('4000000000000002');
				assert.equal(await number.inputValue(), '4000 0000 0000 0002');
				await page.getByText('Visa', { exact: true }).waitFor();
				await page.getByLabel('Expires').pressSequentially('428');
				assert.equal(await page.getByLabel('Expires').inputValue(), '04 / 28');
				await page.getByLabel('Security code').pressSequentially('123');
				await page.getByLabel('Name on the card').fill('Kari Nordmann');
				await page.getByRole('checkbox', { name: /I agree/ }).check();
				await page.getByRole('button', { name: 'Pay €634.90' }).click();
				await page.getByRole('alert').getByText('Your bank declined the payment').waitFor();

				await number.fill('');
				await number.pressSequentially('5555555555554444');
				await page.getByText('Mastercard', { exact: true }).waitFor();
				await page.getByRole('button', { name: 'Pay €634.90' }).click();
				await page.waitForURL('**/order/*');
				await page.getByRole('heading', { name: 'Thank you, Kari' }).waitFor();
				await page.getByText('Card ending in 4444').waitFor();
				await text_is(page.getByRole('main').getByTestId('total'), '€634.90');
				await cart_button(page).and(page.getByRole('button', { name: 'Cart, 0 items' })).waitFor();

				// the order stays, the cart is gone, and there is nothing left to check out
				await page.reload();
				await page.getByRole('heading', { name: 'Thank you, Kari' }).waitFor();
				await page.goto('/checkout');
				await page.waitForURL('**/cart');
				await page.getByText('Your cart is empty').waitFor();
			}
		},
		{
			name: 'checkout: the card fields refuse letters',
			async run(page) {
				await fill_cart(page);
				await open(page, '/checkout/details');
				await fill_details(page);
				await page.getByRole('button', { name: 'Continue to delivery' }).click();
				await page.getByRole('button', { name: 'Continue to payment' }).click();
				await page.waitForURL('**/checkout/payment');

				const number = page.getByLabel('Card number');
				await number.pressSequentially('4242x');
				assert.equal(await number.inputValue(), '4242');
				await number.pressSequentially('4242424242429');
				// a seventeenth digit does not fit
				assert.equal(await number.inputValue(), '4242 4242 4242 4242');
				const code = page.getByLabel('Security code');
				await code.pressSequentially('12a3');
				assert.equal(await code.inputValue(), '123');
			}
		},
		{
			name: 'newsletter: a wrong address, a new one, and the same again',
			async run(page) {
				await open(page, '/about');
				const footer = page.getByRole('contentinfo');
				await footer.getByLabel(/^New products/).fill('nobody');
				await footer.getByRole('button', { name: 'Sign up' }).click();
				await footer.getByText('Enter an email address').waitFor();
				await footer.getByLabel(/^New products/).fill('ola@example.com');
				await footer.getByRole('button', { name: 'Sign up' }).click();
				await footer.getByText('Welcome!').waitFor();
				assert.equal(new URL(page.url()).pathname, '/about');

				await page.reload({ waitUntil: 'networkidle' });
				await footer.getByLabel(/^New products/).fill('ola@example.com');
				await footer.getByRole('button', { name: 'Sign up' }).click();
				await footer.getByText('You are on the list already.').waitFor();
			}
		},
		{
			name: 'pages that do not exist',
			async run(page) {
				const response = await open(page, '/product/snowboard');
				assert.equal(response.status(), 404);
				await page.getByRole('heading', { name: 'You have left the marked trail' }).waitFor();
				await page.getByText('We do not have this product').waitFor();
				await page.getByRole('main').getByRole('link', { name: 'See all products' }).click();
				await page.getByRole('heading', { level: 1, name: 'All products' }).waitFor();
				await page.getByText('42 products', { exact: true }).waitFor();

				assert.equal((await open(page, '/shop/skis')).status(), 404);
				assert.equal((await open(page, '/nowhere/at/all')).status(), 404);
				await page.getByText('This page does not exist').waitFor();
				// with the header, and it works
				await page.getByRole('button', { name: 'Cart, 0 items' }).click();
				await drawer(page).getByText('Nothing in here yet').waitFor();
			}
		},
		{
			name: 'help pages: from one to the next',
			async run(page) {
				await open(page, '/help/shipping');
				await page.getByRole('button', { name: 'When will it arrive?' }).click();
				await page.getByText('Orders before 14:00 leave the same day').waitFor();
				await page.getByRole('contentinfo').getByRole('link', { name: 'Repairs' }).click();
				await page.getByRole('heading', { level: 1, name: 'Repairs' }).waitFor();
				await page.getByText('Anything we ever made').waitFor();
				await count_is(page.getByText('Orders before 14:00 leave the same day'), 0);
			}
		},
		{
			name: 'on a phone: menu, filters in a drawer, the bar to buy, the folded summary',
			async run(page) {
				await page.setViewportSize({ width: 390, height: 844 });
				await open(page, '/');
				await page.getByRole('button', { name: 'Menu' }).click();
				const menu = page.getByRole('dialog', { name: 'Menu' });
				await menu.getByRole('link', { name: 'Knitwear' }).click();
				await page.getByRole('heading', { level: 1, name: 'Knitwear' }).waitFor();
				await menu.waitFor({ state: 'detached' });

				await page.getByRole('button', { name: 'Filters' }).click();
				const filters = page.getByRole('dialog', { name: 'Filters' });
				await pick(filters.getByRole('checkbox', { name: /Oat/ }));
				await filters.getByRole('button', { name: 'Show 3 products' }).click();
				await filters.waitFor({ state: 'detached' });
				await page.getByRole('button', { name: 'Filters (1)' }).waitFor();

				await page.getByRole('main').getByRole('link', { name: 'Røros Crew' }).click();
				await page.getByRole('heading', { level: 1, name: 'Røros Crew' }).waitFor();
				await pick(page.locator('#buy').getByRole('radio', { name: 'S', exact: true }));
				await page.getByRole('region', { name: 'You may also like' }).scrollIntoViewIfNeeded();
				const bar = page.locator('button[form=buy]');
				await bar.waitFor();
				await bar.click();
				await drawer(page).getByText('Oat, S').waitFor();
				await drawer(page).getByRole('link', { name: 'Check out' }).click();
				await page.waitForURL('**/checkout/details');
				await count_is(page.getByTestId('total'), 0);
				await page.getByRole('button', { name: 'Show your order' }).click();
				await text_is(page.getByTestId('total'), '€155.90');
				await page.getByRole('button', { name: 'Hide your order' }).click();
				await count_is(page.getByTestId('total'), 0);
			}
		},
		{
			name: 'without JavaScript the shop still sells',
			async run(page) {
				// `page` has JavaScript. What the server does with a plain form is the same for both
				// runtimes, and checked here because a cart that needs hydration is a broken cart
				const response = await page.request.post('/cart?/add', {
					form: { product: 'trail-cap', colour: 'moss', quantity: '2' },
					headers: { origin: new URL((await page.request.get('/')).url()).origin }
				});
				assert.equal(response.status(), 200);
				await open(page, '/cart');
				await page.getByRole('main').getByText('Trail Cap').waitFor();
				await text_is(page.getByRole('main').getByTestId('total'), '€70.90');
			}
		}
	]
} satisfies Site;
