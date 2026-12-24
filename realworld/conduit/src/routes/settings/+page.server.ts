import { fail, redirect } from '@sveltejs/kit';
import { fields } from '#lib/server/form.ts';
import { endSession, SESSION_COOKIE } from '#lib/server/session.ts';
import { logout, updateUser } from '#lib/server/users.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (!locals.user) redirect(302, '/login');
	return { user: locals.user };
};

export const actions: Actions = {
	save: async ({ locals, request }) => {
		const { password, ...values } = fields(
			await request.formData(),
			'image',
			'username',
			'bio',
			'email',
			'password'
		);

		const result = updateUser(locals.user, { ...values, password });
		if ('errors' in result) return fail(422, { errors: result.errors, values });

		redirect(303, `/profile/${encodeURIComponent(result.user.username)}`);
	},

	logout: ({ cookies }) => {
		logout(cookies.get(SESSION_COOKIE));
		endSession(cookies);
		redirect(303, '/');
	}
};
