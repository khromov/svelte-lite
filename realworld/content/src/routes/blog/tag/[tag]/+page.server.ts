import { posts, tags } from '#lib/server/posts.ts';
import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => tags.map((tag) => ({ tag }));

export const load: PageServerLoad = ({ params }) => {
	if (!tags.includes(params.tag)) error(404, `No posts about ${params.tag}`);
	return {
		tag: params.tag,
		tags,
		posts: posts.filter((post) => post.tags.includes(params.tag))
	};
};
