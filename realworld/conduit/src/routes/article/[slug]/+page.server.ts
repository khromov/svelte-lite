import { fail, redirect } from '@sveltejs/kit';
import { deleteArticle, getArticle, setFavorite } from '#lib/server/articles.ts';
import { addComment, deleteComment, listComments } from '#lib/server/comments.ts';
import { fields, pageOfForm } from '#lib/server/form.ts';
import { renderMarkdown } from '#lib/server/markdown.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const article = getArticle(params.slug, locals.user);
	return {
		article: { ...article, body: renderMarkdown(article.body) },
		comments: listComments(params.slug, locals.user)
	};
};

export const actions: Actions = {
	createComment: async ({ locals, params, request }) => {
		const { body } = fields(await request.formData(), 'body');

		const result = addComment(params.slug, body, locals.user);
		if ('errors' in result) return fail(422, { errors: result.errors });
	},

	deleteComment: async ({ locals, params, request }) => {
		const { id } = fields(await request.formData(), 'id');
		deleteComment(params.slug, Number(id), locals.user);
	},

	deleteArticle: ({ locals, params }) => {
		deleteArticle(params.slug, locals.user);
		redirect(303, '/');
	},

	toggleFavorite: async ({ locals, params, request }) => {
		const { favorited } = fields(await request.formData(), 'favorited');
		setFavorite(params.slug, locals.user, favorited !== 'true');
		redirect(303, pageOfForm(request, `/article/${params.slug}`));
	}
};
