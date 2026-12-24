import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

const documents = import.meta.glob<typeof import('*.md')>('../../../lib/content/legal/*.md');

export const load: PageLoad = async ({ params }) => {
	const load = documents[`../../../lib/content/legal/${params.doc}.md`];
	if (!load) error(404, 'There is no such page');
	const { default: Content, metadata } = await load();
	return { Content, title: metadata.title as string, updated: metadata.updated as string };
};
