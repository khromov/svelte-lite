import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { subscribe } from '#lib/server/newsletter.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request }) => {
		const { success, data } = z.email().safeParse((await request.formData()).get('email'));
		if (!success) return fail(400, { message: 'Enter an email address, like name@example.com' });
		return { message: subscribe(data) ? 'Welcome! The next letter leaves on the first Friday of January.' : 'You are on the list already.' };
	}
};
