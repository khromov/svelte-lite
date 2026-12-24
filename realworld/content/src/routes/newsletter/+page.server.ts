import { fail } from '@sveltejs/kit';
import * as v from 'valibot';
import type { Actions } from './$types';

export const prerender = false;

const Email = v.pipe(v.string(), v.trim(), v.toLowerCase(), v.email());

// in place of the service that sends the emails
const subscribers = new Set<string>();

export const actions: Actions = {
	default: async ({ request }) => {
		const result = v.safeParse(Email, (await request.formData()).get('email'));

		if (!result.success) {
			return fail(400, { message: 'This does not look like an email address.' });
		}
		if (subscribers.has(result.output)) {
			return { message: 'You are on the list already. The next one is on its way.' };
		}

		subscribers.add(result.output);
		return { message: `Thank you. We sent a link to ${result.output} to confirm it.` };
	}
};
