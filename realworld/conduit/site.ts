import type { Page } from 'playwright';
import { expect } from 'playwright/test';
import type { Site } from '../run.ts';

const FEATURED = {
	title: 'Optimistic UI without the lies',
	path: '/article/optimistic-ui-without-the-lies'
};

// the forms and links also work before the page is hydrated, and that is not what is tested here
const IDLE = { waitUntil: 'networkidle' } as const;
const visit = (page: Page, path: string) => page.goto(path, IDLE);

/** Everybody in the seed has the same password, see src/lib/server/seed/users.ts */
async function sign_in(page: Page, username: string, password = 'conduit') {
	await visit(page, '/login');
	await page.getByLabel('Email').fill(`${username}@conduit.example`);
	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page.locator('.navbar')).toContainText(username);
	await expect(page).toHaveURL('/');
}

async function sign_up(page: Page, username: string) {
	await visit(page, '/register');
	await page.getByLabel('Username').fill(username);
	await page.getByLabel('Email').fill(`${username}@visitors.example`);
	await page.getByLabel('Password').fill('correct horse');
	await page.getByRole('button', { name: 'Sign up' }).click();
	await expect(page.locator('.navbar')).toContainText(username);
	await expect(page).toHaveURL('/');
}

async function write_article(page: Page, article: { title: string; body: string; tags: string[] }) {
	await page.locator('.navbar').getByRole('link', { name: 'New Article' }).click();
	await page.getByLabel('Article Title').fill(article.title);
	await page.getByLabel("What's this article about?").fill(`About ${article.title}`);
	await page.getByLabel('Write your article').fill(article.body);
	for (const tag of article.tags) {
		await page.getByLabel('Enter tags').fill(tag);
		await page.getByLabel('Enter tags').press('Enter');
	}
	await page.getByRole('button', { name: 'Publish Article' }).click();
	await expect(page.locator('.article-page h1').first()).toHaveText(article.title);
}

/** Holds back the answers to matching requests until `release` is called */
async function hold(page: Page, matches: (url: URL) => boolean) {
	let release!: () => void;
	const released = new Promise<void>((resolve) => (release = resolve));
	await page.route(matches, async (route) => {
		await released;
		await route.continue();
	});
	return release;
}

const previews = (page: Page) => page.locator('.article-preview');
const comments = (page: Page) => page.locator('.card:not(.comment-form)');
const tab = (page: Page, name: string) => page.locator('.outline-active').getByRole('link', { name });

export default {
	title: 'Conduit',
	description:
		'RealWorld’s clone of Medium: feeds, articles in markdown, comments, profiles and an editor, with form actions and a session in a cookie',
	port: 4304,

	pages: [
		{ label: 'Home', path: '/' },
		{ label: 'Home, signed in', path: '/', before: (page) => sign_in(page, 'maya-lindqvist') },
		{ label: 'Article', path: FEATURED.path },
		{ label: 'Profile', path: '/profile/maya-lindqvist' },
		{
			label: 'Editor',
			path: '/editor/optimistic-ui-without-the-lies',
			before: (page) => sign_in(page, 'maya-lindqvist')
		}
	],

	flows: [
		{
			name: 'browses the feed, its pages and a tag',
			async run(page) {
				await visit(page, '/');
				await expect(page.locator('.banner')).toContainText('A place to share your knowledge.');
				await expect(tab(page, 'Global Feed')).toHaveClass(/active/);
				await expect(tab(page, 'Your Feed')).toHaveCount(0);
				await expect(previews(page)).toHaveCount(10);
				await expect(previews(page).first()).toContainText(FEATURED.title);

				await page.getByRole('link', { name: 'Page 2' }).click();
				await expect(page).toHaveURL('/?page=2');
				await expect(page.locator('.page-item.active')).toHaveText('2');
				await expect(previews(page)).toHaveCount(10);
				await expect(previews(page).first()).not.toContainText(FEATURED.title);

				await page.locator('.sidebar').getByRole('link', { name: 'coffee' }).click();
				await expect(page).toHaveURL('/tag/coffee');
				await expect(tab(page, 'coffee')).toHaveClass(/active/);
				await expect(tab(page, 'Global Feed')).not.toHaveClass(/active/);
				await expect(previews(page)).toHaveCount(4);
				await expect(page.locator('.pagination')).toHaveCount(0);
				await expect(page).toHaveTitle('#coffee — Conduit');

				await page.locator('.sidebar').getByRole('link', { name: 'hiking' }).click();
				await expect(tab(page, 'hiking')).toHaveClass(/active/);
				await expect(tab(page, 'coffee')).toHaveCount(0);

				await tab(page, 'Global Feed').click();
				await expect(page).toHaveURL('/');
				await expect(previews(page)).toHaveCount(10);
				await expect(tab(page, 'hiking')).toHaveCount(0);

				await page.goBack();
				await expect(tab(page, 'hiking')).toHaveClass(/active/);
			}
		},
		{
			name: 'reads an article and the comments',
			async run(page) {
				await visit(page, '/');
				await previews(page).first().getByRole('heading').click();
				await expect(page).toHaveURL(FEATURED.path);
				await expect(page).toHaveTitle(`${FEATURED.title} — Conduit`);

				const content = page.locator('.article-content');
				await expect(content.locator('h2').first()).toHaveText('1. Only predict what you already know');
				await expect(content.locator('pre code')).toContainText('$derived(article.favorited)');
				await expect(content.locator('blockquote')).toBeVisible();
				await expect(content.locator('ol li')).toHaveCount(3);
				await expect(content.locator('.tag-list li')).toHaveText(['svelte', 'javascript', 'webdev']);

				await expect(comments(page)).toHaveCount(7);
				await expect(page.locator('.comment-form')).toHaveCount(0);
				await expect(page.getByText('to add comments on this article')).toBeVisible();
				await expect(page.getByLabel('Delete comment')).toHaveCount(0);

				await comments(page).first().getByRole('link', { name: 'sam-whitlock' }).click();
				await expect(page).toHaveURL('/profile/sam-whitlock');
			}
		},
		{
			name: 'looks at profiles',
			async run(page) {
				await visit(page, '/profile/maya-lindqvist');
				await expect(page.locator('.user-info')).toContainText('delete code for fun');
				await expect(previews(page)).toHaveCount(10);
				await page.getByRole('link', { name: 'Page 2' }).click();
				await expect(previews(page)).toHaveCount(1);
				await expect(previews(page)).toContainText('Hello, Conduit');

				await tab(page, 'Favorited Articles').click();
				await expect(page).toHaveURL('/profile/maya-lindqvist/favorites');
				await expect(page).toHaveTitle('Favorites of maya-lindqvist — Conduit');
				await expect(tab(page, 'Favorited Articles')).toHaveClass(/active/);
				await expect(page.locator('.article-meta .author').first()).not.toHaveText('maya-lindqvist');

				await page.locator('.article-meta .author', { hasText: 'nora-haddad' }).first().click();
				await expect(page.locator('.user-info h4')).toHaveText('nora-haddad');
				await expect(tab(page, 'Articles').first()).toHaveClass(/active/);

				// somebody without articles, a bio or a picture
				await visit(page, '/profile/ben-achterberg');
				await expect(page.locator('.empty-feed-message')).toHaveText('No articles are here... yet.');
				await expect(page.locator('.user-info p')).toHaveCount(0);
				await expect(page.locator('.user-img')).toHaveAttribute('src', /default-avatar\.svg/);
			}
		},
		{
			name: 'has to sign in for what needs an account',
			async run(page) {
				await visit(page, '/');
				await page.getByRole('link', { name: `Sign in to favorite ${FEATURED.title}` }).click();
				await expect(page).toHaveURL('/login');

				await visit(page, FEATURED.path);
				await page.getByRole('link', { name: 'Follow maya-lindqvist' }).first().click();
				await expect(page).toHaveURL('/login');

				for (const path of ['/editor', '/settings', '/?feed=following']) {
					await visit(page, path);
					await expect(page).toHaveURL('/login');
				}
			}
		},
		{
			name: 'signs up',
			async run(page) {
				await visit(page, '/');
				await page.locator('.navbar').getByRole('link', { name: 'Sign up' }).click();
				await page.getByLabel('Username').fill('Maya-Lindqvist');
				await page.getByLabel('Email').fill('maya-lindqvist@conduit.example');
				await page.getByLabel('Password').fill('something');
				await page.getByRole('button', { name: 'Sign up' }).click();
				await expect(page.locator('.error-messages li')).toHaveText([
					'username has already been taken',
					'email has already been taken'
				]);
				// what was typed is still there
				await expect(page.getByLabel('Username')).toHaveValue('Maya-Lindqvist');

				await page.getByLabel('Username').fill('ingrid');
				await page.getByLabel('Email').fill('ingrid@visitors.example');
				await page.getByRole('button', { name: 'Sign up' }).click();
				await expect(page).toHaveURL('/');
				await expect(page.locator('.navbar .nav-link')).toContainText([
					'Home',
					'New Article',
					'Settings',
					'ingrid'
				]);
				await expect(page.locator('.navbar .user-pic')).toHaveAttribute('src', /default-avatar\.svg/);
				await expect(page.locator('.banner')).toHaveCount(0);

				await tab(page, 'Your Feed').click();
				await expect(page).toHaveURL('/?feed=following');
				await expect(page.locator('.empty-feed-message')).toContainText('Your feed is empty');
				await page.locator('.empty-feed-message').getByRole('link').click();
				await expect(previews(page)).toHaveCount(10);
			}
		},
		{
			name: 'signs in and out',
			async run(page) {
				await visit(page, '/login');
				await page.getByLabel('Email').fill('tomas-okafor@conduit.example');
				await page.getByLabel('Password').fill('wrong');
				await page.getByRole('button', { name: 'Sign in' }).click();
				await expect(page.locator('.error-messages')).toHaveText('email or password is invalid');
				await expect(page.getByLabel('Email')).toHaveValue('tomas-okafor@conduit.example');

				await page.getByLabel('Password').fill('conduit');
				await page.getByLabel('Password').press('Enter');
				await expect(page).toHaveURL('/');
				await expect(page.locator('.navbar')).toContainText('tomas-okafor');

				await page.reload(IDLE);
				await expect(page.locator('.navbar')).toContainText('tomas-okafor');
				await visit(page, '/login');
				await expect(page).toHaveURL('/');

				await tab(page, 'Your Feed').click();
				await expect(tab(page, 'Your Feed')).toHaveClass(/active/);
				await expect(tab(page, 'Global Feed')).not.toHaveClass(/active/);
				await expect(previews(page)).toHaveCount(10);
				await page.getByRole('link', { name: 'Page 2' }).click();
				await expect(page).toHaveURL('/?feed=following&page=2');
				const authors = await page.locator('.article-meta .author').allTextContents();
				expect(['maya-lindqvist', 'elena-petrova', 'jonas-weber']).toEqual(
					expect.arrayContaining([...new Set(authors)])
				);

				await page.locator('.navbar').getByRole('link', { name: 'Settings' }).click();
				await page.getByRole('button', { name: 'Or click here to logout.' }).click();
				await expect(page).toHaveURL('/');
				await expect(page.locator('.navbar')).toContainText('Sign in');
				await expect(page.locator('.navbar')).not.toContainText('tomas-okafor');
			}
		},
		{
			name: 'favorites an article in a list',
			async run(page) {
				await sign_up(page, 'frida');
				const button = previews(page).first().locator('.article-meta button');
				await expect(button).toHaveClass(/btn-outline-primary/);
				await expect(button).toHaveText('6');
				await button.click();
				await expect(button).toHaveClass(/btn-primary/);
				await expect(button).toHaveText('7');
				await expect(button).toBeEnabled();
				await expect(page).toHaveURL('/');

				await page.locator('.navbar').getByRole('link', { name: 'frida' }).click();
				await expect(page.locator('.empty-feed-message')).toBeVisible();
				await tab(page, 'Favorited Articles').click();
				await expect(previews(page)).toHaveCount(1);
				await expect(previews(page)).toContainText(FEATURED.title);

				await page.reload(IDLE);
				await expect(button).toHaveText('7');
				await button.click();
				await expect(button).toHaveText('6');
				await expect(button).toBeEnabled();
				await page.reload(IDLE);
				await expect(page.locator('.empty-feed-message')).toBeVisible();
			}
		},
		{
			name: 'favorites before the server has answered',
			async run(page) {
				await sign_up(page, 'gustav');
				await visit(page, FEATURED.path);
				const buttons = page.getByRole('button', { name: 'Favorite Article' });
				const undo = page.getByRole('button', { name: 'Unfavorite Article' });
				await expect(buttons).toHaveCount(2);
				await expect(undo).toHaveCount(0);

				const release = await hold(page, (url) => url.search.includes('toggleFavorite'));
				await buttons.first().click();
				await expect(undo).toHaveCount(2);
				await expect(undo.first()).toContainText('(7)');
				await expect(undo.last()).toContainText('(7)');
				await expect(undo.first()).toBeDisabled();
				release();
				await expect(undo.first()).toBeEnabled();

				await page.reload(IDLE);
				await expect(undo.last()).toContainText('(7)');
				await undo.last().click();
				await expect(undo).toHaveCount(0);
				await expect(buttons.first()).toContainText('(6)');
				await expect(buttons.last()).toBeEnabled();
			}
		},
		{
			name: 'is told when the session is over',
			async run(page) {
				await sign_up(page, 'hedda');
				await page.context().clearCookies();
				await previews(page).first().locator('.article-meta button').click();
				await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
				await expect(page.getByText('You have to sign in to do that')).toBeVisible();
				await page.getByRole('link', { name: 'Back to the articles' }).click();
				await expect(previews(page)).toHaveCount(10);
				await expect(page.locator('.navbar')).toContainText('Sign in');
			}
		},
		{
			name: 'follows authors and reads their articles',
			async run(page) {
				await sign_up(page, 'ivar');
				await visit(page, '/profile/lucas-moreau');
				await page.getByRole('button', { name: 'Follow lucas-moreau' }).click();
				const unfollow = page.getByRole('button', { name: 'Unfollow lucas-moreau' });
				await expect(unfollow).toHaveClass(/btn-secondary/);
				await expect(unfollow).toBeEnabled();

				// the button is in the layout, which stays
				await tab(page, 'Favorited Articles').click();
				await expect(page).toHaveURL('/profile/lucas-moreau/favorites');
				await expect(unfollow).toBeVisible();

				await visit(page, FEATURED.path);
				await page.getByRole('button', { name: 'Follow maya-lindqvist' }).last().click();
				await expect(page.getByRole('button', { name: 'Unfollow maya-lindqvist' })).toHaveCount(2);
				await expect(page.getByRole('button', { name: 'Unfollow maya-lindqvist' }).last()).toBeEnabled();

				await page.locator('.navbar-brand').click();
				await tab(page, 'Your Feed').click();
				await expect(page.locator('.page-item')).toHaveCount(2);
				await expect(previews(page)).toHaveCount(10);

				await previews(page).locator('.author', { hasText: 'maya-lindqvist' }).first().click();
				await page.getByRole('button', { name: 'Unfollow maya-lindqvist' }).click();
				await expect(page.getByRole('button', { name: /^\s*Follow maya-lindqvist/ })).toBeEnabled();
				await visit(page, '/?feed=following');
				await expect(previews(page)).toHaveCount(4);
			}
		},
		{
			name: 'comments',
			async run(page) {
				await sign_up(page, 'josefin');
				await visit(page, FEATURED.path);
				const text = page.getByLabel('Write a comment');
				const post = page.getByRole('button', { name: 'Post Comment' });

				await post.click();
				await expect(page.locator('.error-messages')).toHaveText("body can't be blank");

				await text.fill('First!\nWith a second line.');
				await post.click();
				await expect(comments(page)).toHaveCount(8);
				await expect(comments(page).first()).toContainText('With a second line.');
				await expect(comments(page).first()).toContainText('josefin');
				await expect(text).toHaveValue('');
				await expect(page.locator('.error-messages')).toHaveCount(0);

				const release = await hold(page, (url) => url.search.includes('createComment'));
				await text.fill('<b>Not</b> bold');
				await post.click();
				await expect(page.getByRole('button', { name: 'Posting…' })).toBeDisabled();
				release();
				await expect(comments(page)).toHaveCount(9);
				await expect(comments(page).first().locator('.card-text')).toHaveText('<b>Not</b> bold');
				await expect(post).toBeEnabled();

				// only her own
				await expect(page.getByLabel('Delete comment')).toHaveCount(2);
				await comments(page).nth(1).getByLabel('Delete comment').click();
				await expect(comments(page)).toHaveCount(8);
				await expect(page.getByText('With a second line.')).toHaveCount(0);
				await expect(page.getByLabel('Delete comment')).toHaveCount(1);

				await page.reload(IDLE);
				await expect(comments(page)).toHaveCount(8);
				await page.getByLabel('Delete comment').click();
				await expect(comments(page)).toHaveCount(7);
			}
		},
		{
			name: 'writes, edits and deletes an article',
			async run(page) {
				await sign_up(page, 'karl');
				await page.locator('.navbar').getByRole('link', { name: 'New Article' }).click();
				await page.getByRole('button', { name: 'Publish Article' }).click();
				await expect(page.locator('.error-messages li')).toHaveText([
					"title can't be blank",
					"description can't be blank",
					"body can't be blank"
				]);

				const tags = page.locator('.editor-page .tag-list');
				const enter_tag = async (tag: string) => {
					await page.getByLabel('Enter tags').fill(tag);
					await page.getByLabel('Enter tags').press('Enter');
				};
				await page.getByLabel('Article Title').fill('Knots for beginners');
				await page.getByLabel("What's this article about?").fill('Three of them are enough');
				await page
					.getByLabel('Write your article')
					.fill('## The bowline\n\nIt **holds**.\n\n<script>alert(1)</script><img src="/images/default-avatar.svg" onerror="alert(2)">');
				for (const tag of ['sailing', 'rope', 'hiking', 'rope']) await enter_tag(tag);
				await expect(tags.getByRole('button')).toHaveText(['sailing', 'rope', 'hiking']);
				await expect(page.getByLabel('Enter tags')).toHaveValue('');
				await tags.getByRole('button', { name: 'Remove rope' }).click();
				await expect(tags.getByRole('button')).toHaveText(['sailing', 'hiking']);

				// a refused submission keeps all of it
				await page.getByLabel("What's this article about?").fill(' ');
				await page.getByRole('button', { name: 'Publish Article' }).click();
				await expect(page.locator('.error-messages li')).toHaveText(["description can't be blank"]);
				await expect(page.getByLabel('Article Title')).toHaveValue('Knots for beginners');
				await expect(tags.getByRole('button')).toHaveText(['sailing', 'hiking']);
				await page.getByLabel("What's this article about?").fill('Three of them are enough');
				await page.getByRole('button', { name: 'Publish Article' }).click();

				await expect(page).toHaveURL('/article/knots-for-beginners');
				const content = page.locator('.article-content');
				await expect(content.locator('h2')).toHaveText('The bowline');
				await expect(content.locator('strong')).toHaveText('holds');
				await expect(content.locator('script')).toHaveCount(0);
				await expect(content.locator('[onerror]')).toHaveCount(0);
				await expect(content.locator('.tag-list li')).toHaveText(['sailing', 'hiking']);
				await expect(page.getByRole('button', { name: 'Follow karl' })).toHaveCount(0);

				await page.locator('.navbar').getByRole('link', { name: 'Home' }).click();
				await expect(previews(page).first()).toContainText('Knots for beginners');
				await expect(page.locator('.sidebar')).toContainText('sailing');
				await previews(page).first().getByRole('heading').click();

				await page.getByRole('link', { name: 'Edit Article' }).first().click();
				await expect(page).toHaveURL('/editor/knots-for-beginners');
				await expect(page.getByLabel('Article Title')).toHaveValue('Knots for beginners');
				await expect(page.getByLabel('Write your article')).toHaveValue(/## The bowline/);
				await page.getByLabel('Article Title').fill('Knots for everybody');
				for (const tag of ['sailing', 'hiking']) {
					await tags.getByRole('button', { name: `Remove ${tag}` }).click();
				}
				await expect(tags.getByRole('button')).toHaveCount(0);
				await page.getByRole('button', { name: 'Publish Article' }).click();
				await expect(page).toHaveURL('/article/knots-for-everybody');
				await expect(page.locator('.banner h1')).toHaveText('Knots for everybody');
				await expect(content.locator('.tag-list li')).toHaveCount(0);

				await page.getByRole('button', { name: 'Delete Article' }).first().click();
				await expect(page).toHaveURL('/');
				await expect(previews(page).first()).toContainText(FEATURED.title);
				await page.goBack();
				await expect(page.getByRole('heading', { name: 'Not found!' })).toBeVisible();
				await expect(page).toHaveTitle('Not found! — Conduit');
			}
		},
		{
			name: 'cannot change what belongs to somebody else',
			async run(page) {
				await sign_in(page, 'ben-achterberg');
				await visit(page, FEATURED.path);
				await expect(page.getByRole('link', { name: 'Edit Article' })).toHaveCount(0);
				await expect(page.getByRole('button', { name: 'Delete Article' })).toHaveCount(0);
				await expect(page.getByLabel('Delete comment')).toHaveCount(1);
				await visit(page, '/editor/optimistic-ui-without-the-lies');
				await expect(page.getByText('Only its author can change an article')).toBeVisible();
			}
		},
		{
			name: 'changes the settings',
			async run(page) {
				await sign_up(page, 'lovisa');
				await write_article(page, { title: 'Bread', body: 'Flour, water, salt.', tags: ['baking'] });
				await page.locator('.navbar').getByRole('link', { name: 'lovisa' }).click();
				await page.getByRole('link', { name: 'Edit Profile Settings' }).click();

				await expect(page.getByLabel('Your Name')).toHaveValue('lovisa');
				await expect(page.getByLabel('Email')).toHaveValue('lovisa@visitors.example');
				await page.getByLabel('Your Name').fill('tomas-okafor');
				await page.getByLabel('Email').fill('not an address');
				await page.getByRole('button', { name: 'Update Settings' }).click();
				await expect(page.locator('.error-messages li')).toHaveText([
					'email is invalid',
					'username has already been taken'
				]);
				await expect(page.getByLabel('Your Name')).toHaveValue('tomas-okafor');
				await expect(page.getByLabel('Your Name')).toBeEnabled();

				await page.getByLabel('URL of profile picture').fill('/images/avatars/aiko-tanaka.jpg');
				await page.getByLabel('Your Name').fill('Lovisa Berg');
				await page.getByLabel('Short bio about you').fill('Bakes.');
				await page.getByLabel('Email').fill('lovisa@bread.example');
				await page.getByLabel('New Password').fill('sourdough');
				await page.getByRole('button', { name: 'Update Settings' }).click();
				await expect(page).toHaveURL('/profile/Lovisa%20Berg');
				await expect(page.locator('.user-info h4')).toHaveText('Lovisa Berg');
				await expect(page.locator('.user-info p')).toHaveText('Bakes.');
				await expect(page.locator('.user-img')).toHaveAttribute('src', /aiko-tanaka/);
				await expect(page.locator('.navbar .user-pic')).toHaveAttribute('src', /aiko-tanaka/);
				await expect(page.locator('.navbar')).toContainText('Lovisa Berg');
				await expect(previews(page)).toContainText('Bread');

				await page.locator('.navbar').getByRole('link', { name: 'Settings' }).click();
				await page.getByRole('button', { name: 'Or click here to logout.' }).click();
				await page.locator('.navbar').getByRole('link', { name: 'Sign in' }).click();
				await page.getByLabel('Email').fill('lovisa@bread.example');
				await page.getByLabel('Password').fill('sourdough');
				await page.getByRole('button', { name: 'Sign in' }).click();
				await expect(page.locator('.navbar')).toContainText('Lovisa Berg');
			}
		},
		{
			name: 'sees that a slow page is loading',
			async run(page) {
				await visit(page, '/');
				await expect(page.getByRole('progressbar')).toHaveCount(0);
				const release = await hold(page, (url) => url.pathname.includes('/profile/'));
				await page.locator('.article-meta .author').first().click();
				await expect(page.getByRole('progressbar')).toHaveCount(1);
				await expect(page.locator('.progress')).toHaveAttribute('style', /width: [2-9]\d(\.\d+)?%/);
				await expect(page.locator('.fade')).toHaveCount(1);
				release();
				await expect(page.locator('.profile-page')).toBeVisible();
				await expect(page.getByRole('progressbar')).toHaveCount(0);
				await expect(page.locator('.fade')).toHaveCount(0);
			}
		},
		{
			name: 'gets a page for an address that does not exist',
			async run(page) {
				await visit(page, '/article/this-was-never-written');
				await expect(page.getByRole('heading', { name: 'Not found!' })).toBeVisible();
				await expect(page.getByText('its author has deleted it')).toBeVisible();
				await visit(page, '/profile/nobody');
				await expect(page.getByText('There is nobody here called nobody')).toBeVisible();
				await page.getByRole('link', { name: 'Back to the articles' }).click();
				await expect(previews(page)).toHaveCount(10);
			}
		}
	]
} satisfies Site;
