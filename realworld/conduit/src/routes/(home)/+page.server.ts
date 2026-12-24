import { redirect } from '@sveltejs/kit';
import { feedArticles, listArticles, pageNumber } from '#lib/server/articles.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	const page = pageNumber(url);

	if (url.searchParams.get('feed') === 'following') {
		if (!locals.user) redirect(302, '/login');
		return { following: true, ...feedArticles(page, locals.user) };
	}

	return { following: false, ...listArticles({}, page, locals.user) };
};
