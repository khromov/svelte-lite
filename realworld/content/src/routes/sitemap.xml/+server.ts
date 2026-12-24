import { doc_pages } from '#lib/docs.ts';
import { posts, tags } from '#lib/server/posts.ts';
import { absolute } from '#lib/site.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = () => {
	const pages: Array<{ path: string; date?: string }> = [
		{ path: '/' },
		{ path: '/pricing' },
		{ path: '/about' },
		{ path: '/contact' },
		{ path: '/blog', date: posts[0].date },
		...posts.map(({ slug, date }) => ({ path: `/blog/${slug}`, date })),
		...tags.map((tag) => ({ path: `/blog/tag/${tag}` })),
		...doc_pages.map(({ slug }) => ({ path: slug ? `/docs/${slug}` : '/docs' })),
		{ path: '/legal/privacy' },
		{ path: '/legal/terms' }
	];

	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
	.map(
		({ path, date }) =>
			`	<url><loc>${absolute(path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`
	)
	.join('\n')}
</urlset>
`,
		{ headers: { 'content-type': 'application/xml' } }
	);
};
