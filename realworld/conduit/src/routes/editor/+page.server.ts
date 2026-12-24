import { fail, redirect } from '@sveltejs/kit';
import { readArticle } from '#lib/server/article-form.ts';
import { createArticle } from '#lib/server/articles.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (!locals.user) redirect(302, '/login');
};

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const values = await readArticle(request);

		const result = createArticle(values, locals.user);
		if ('errors' in result) return fail(422, { errors: result.errors, values });

		redirect(303, `/article/${result.article.slug}`);
	}
};
