import { fail } from '@sveltejs/kit';
import * as v from 'valibot';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

const topics = ['trial', 'sales', 'support', 'other'] as const;

const Message = v.object({
	name: v.pipe(v.string(), v.trim(), v.minLength(2, 'Tell us what to call you.')),
	email: v.pipe(v.string(), v.trim(), v.email('This does not look like an email address.')),
	company: v.pipe(v.string(), v.trim(), v.maxLength(120, 'That is longer than we can store.')),
	topic: v.picklist(topics, 'Choose what it is about.'),
	message: v.pipe(
		v.string(),
		v.trim(),
		v.minLength(20, 'A sentence or two more helps us send it to the right person.'),
		v.maxLength(4000, 'Please keep it under 4,000 characters.')
	)
});

export const load: PageServerLoad = ({ url }) => {
	const topic = url.searchParams.get('topic');
	return { topic: topics.find((known) => known === topic) ?? '' };
};

export const actions: Actions = {
	default: async ({ request }) => {
		const values = Object.fromEntries(await request.formData()) as Record<string, string>;
		const result = v.safeParse(Message, values);

		if (!result.success) {
			const { nested } = v.flatten<typeof Message>(result.issues);
			return fail(400, { values, errors: nested ?? {} });
		}

		// this is where it would go to the help desk
		return { sent: true, name: result.output.name.split(' ')[0], email: result.output.email };
	}
};
