import { fail, redirect } from '@sveltejs/kit';
import { fields } from '#lib/server/form.ts';
import { startSession } from '#lib/server/session.ts';
import { register } from '#lib/server/users.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(302, '/');
};

export const actions: Actions = {
	default: async ({ cookies, request }) => {
		const input = fields(await request.formData(), 'username', 'email', 'password');

		const result = register(input);
		if ('errors' in result) {
			const { username, email } = input;
			return fail(422, { errors: result.errors, username, email });
		}

		startSession(cookies, result.token);
		redirect(303, '/');
	}
};
