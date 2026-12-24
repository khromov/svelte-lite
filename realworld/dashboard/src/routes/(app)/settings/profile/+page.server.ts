import { fail } from '@sveltejs/kit';
import { message, superValidate } from 'sveltekit-superforms/server';
import { zod4 } from 'sveltekit-superforms/adapters';
import { profileSchema } from '#lib/schemas.js';
import { settings } from '#lib/server/store.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const { name, title } = locals.member!;
	return { form: await superValidate({ name, title, ...settings.profile }, zod4(profileSchema), { errors: false }) };
};

export const actions: Actions = {
	async default({ request, locals }) {
		const form = await superValidate(request, zod4(profileSchema));
		if (!form.valid) return fail(400, { form });
		const { name, title, ...profile } = form.data;
		Object.assign(locals.member!, { name, title });
		settings.profile = profile;
		return message(form, 'Your profile is saved');
	}
};
