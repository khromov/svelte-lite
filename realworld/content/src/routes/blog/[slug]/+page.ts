import type { PageLoad } from './$types';

const documents = import.meta.glob<typeof import('*.md')>('../../../lib/content/blog/*.md');

export const load: PageLoad = async ({ params, data }) => {
	const document = await documents[`../../../lib/content/blog/${params.slug}.md`]();
	return { ...data, Content: document.default, headings: document.plugin_data?.toc?.headings ?? [] };
};
