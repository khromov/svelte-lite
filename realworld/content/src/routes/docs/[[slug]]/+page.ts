import { doc_pages } from '#lib/docs.ts';
import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageLoad } from './$types';

const documents = import.meta.glob<typeof import('*.md')>('../../../lib/content/docs/*.md');

export const entries: EntryGenerator = () => doc_pages.map(({ slug }) => ({ slug }));

const link = (page?: { slug: string; title: string }) => page && { slug: page.slug, title: page.title };

export const load: PageLoad = async ({ params }) => {
	const slug = params.slug ?? '';
	const index = doc_pages.findIndex((page) => page.slug === slug);
	if (index === -1) error(404, 'There is no such page in the docs');

	const document = await documents[`../../../lib/content/docs/${slug || 'introduction'}.md`]();

	return {
		title: doc_pages[index].title,
		group: doc_pages[index].group,
		description: document.metadata.description as string,
		Content: document.default,
		headings: document.plugin_data?.toc?.headings ?? [],
		previous: link(doc_pages[index - 1]),
		next: link(doc_pages[index + 1])
	};
};
