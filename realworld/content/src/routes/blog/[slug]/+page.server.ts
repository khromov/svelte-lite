import { posts } from '#lib/server/posts.ts';
import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => posts.map(({ slug }) => ({ slug }));

const link = (index: number) => {
	const post = posts[index];
	return post ? { slug: post.slug, title: post.title } : null;
};

export const load: PageServerLoad = ({ params }) => {
	const index = posts.findIndex((post) => post.slug === params.slug);
	if (index === -1) error(404, 'There is no such post');
	// the list starts with the newest
	return { post: posts[index], previous: link(index + 1), next: link(index - 1) };
};
