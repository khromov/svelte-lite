import { fail } from '@sveltejs/kit';
import { message, superValidate } from 'sveltekit-superforms/server';
import { zod4 } from 'sveltekit-superforms/adapters';
import { notificationSchema } from '#lib/schemas.js';
import { settings } from '#lib/server/store.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({
	form: await superValidate(settings.notifications, zod4(notificationSchema), { errors: false })
});

export const actions: Actions = {
	async default({ request }) {
		const form = await superValidate(request, zod4(notificationSchema));
		if (!form.valid) return fail(400, { form });
		settings.notifications = form.data;
		return message(form, 'Your notifications are saved');
	}
};
