import { redirect } from '@sveltejs/kit';
import { endSession } from '#lib/server/auth.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => redirect(303, '/overview');

export const actions: Actions = {
	default({ cookies }) {
		endSession(cookies);
		redirect(303, '/login');
	}
};
