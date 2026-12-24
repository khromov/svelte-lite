import { fail, redirect } from '@sveltejs/kit';
import { readArticle } from '#lib/server/article-form.ts';
import { getOwnArticle, updateArticle } from '#lib/server/articles.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	if (!locals.user) redirect(302, '/login');
	return { article: getOwnArticle(params.slug, locals.user) };
};

export const actions: Actions = {
	default: async ({ locals, params, request }) => {
		const values = await readArticle(request);

		const result = updateArticle(params.slug, values, locals.user);
		if ('errors' in result) return fail(422, { errors: result.errors, values });

		redirect(303, `/article/${result.article.slug}`);
	}
};
