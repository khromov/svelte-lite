import { posts } from '#lib/server/posts.ts';
import { absolute, site } from '#lib/site.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

const escape = (text: string) =>
	text.replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]!);

export const GET: RequestHandler = () => {
	const items = posts.map(
		({ slug, title, description, date, tags }) => `		<item>
			<title>${escape(title)}</title>
			<link>${absolute(`/blog/${slug}`)}</link>
			<guid>${absolute(`/blog/${slug}`)}</guid>
			<pubDate>${new Date(date).toUTCString()}</pubDate>
			<description>${escape(description)}</description>
${tags.map((tag) => `			<category>${escape(tag)}</category>`).join('\n')}
		</item>`
	);

	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
	<channel>
		<title>The ${site.name} blog</title>
		<link>${absolute('/blog')}</link>
		<atom:link href="${absolute('/blog/rss.xml')}" rel="self" type="application/rss+xml" />
		<description>${escape(site.description)}</description>
		<language>en</language>
${items.join('\n')}
	</channel>
</rss>
`,
		{ headers: { 'content-type': 'application/rss+xml' } }
	);
};
