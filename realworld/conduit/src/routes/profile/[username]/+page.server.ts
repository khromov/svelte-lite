import { redirect } from '@sveltejs/kit';
import { listArticles, pageNumber } from '#lib/server/articles.ts';
import { fields, pageOfForm } from '#lib/server/form.ts';
import { setFollowing } from '#lib/server/users.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) =>
	listArticles({ author: params.username }, pageNumber(url), locals.user);

export const actions: Actions = {
	toggleFollow: async ({ locals, params, request }) => {
		const { following } = fields(await request.formData(), 'following');
		setFollowing(params.username, locals.user, following !== 'true');
		redirect(303, pageOfForm(request, `/profile/${encodeURIComponent(params.username)}`));
	}
};
