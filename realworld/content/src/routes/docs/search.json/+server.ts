import { doc_pages } from '#lib/docs.ts';
import type { SearchRecord } from '#lib/components/docs/SearchDialog.svelte';
import { json } from '@sveltejs/kit';
import type { DocumentText } from 'mdsvex';
import type { RequestHandler } from './$types';

export const prerender = true;

const texts = import.meta.glob<DocumentText>('../../../lib/content/docs/*.md', {
	query: '?text',
	import: 'default',
	eager: true
});

export const GET: RequestHandler = () => {
	const records: SearchRecord[] = [];

	for (const { slug, title } of doc_pages) {
		const path = slug ? `/docs/${slug}` : '/docs';
		const { sections } = texts[`../../../lib/content/docs/${slug || 'introduction'}.md`];
		for (const { id, heading, text } of sections) {
			records.push({
				id: records.length,
				href: id ? `${path}#${id}` : path,
				page: title,
				heading,
				text
			});
		}
	}

	return json(records);
};
