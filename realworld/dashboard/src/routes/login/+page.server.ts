import { fail, redirect } from '@sveltejs/kit';
import { startSession, verifyCredentials } from '#lib/server/auth.js';
import type { Actions } from './$types';

/** Only paths of this site, so that a link to the sign-in page cannot lead somewhere else */
const safePath = (path: string | null) => (path && /^\/(?![/\\])/.test(path) ? path : '/overview');

export const actions: Actions = {
	async default({ request, cookies, url }) {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim();
		const password = String(form.get('password') ?? '');

		const errors: { email?: string; password?: string } = {};
		if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter your email address';
		if (!password) errors.password = 'Enter your password';
		if (errors.email || errors.password) return fail(400, { email, errors });

		const member = verifyCredentials(email, password);
		if (!member) {
			errors.password = 'The email address or the password is not right';
			return fail(401, { email, errors });
		}

		startSession(cookies, member.id, form.has('remember'));
		redirect(303, safePath(url.searchParams.get('redirectTo')));
	}
};
