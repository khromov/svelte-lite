import { fail } from '@sveltejs/kit';
import { message, setError, superValidate } from 'sveltekit-superforms/server';
import { zod4 } from 'sveltekit-superforms/adapters';
import { workspaceSchema } from '#lib/schemas.js';
import { settings } from '#lib/server/store.js';
import type { Actions, PageServerLoad } from './$types';

/** Names of pages, which a workspace cannot have */
const RESERVED = ['admin', 'api', 'login', 'www', 'support'];

export const load: PageServerLoad = async () => ({
	form: await superValidate(settings.workspace, zod4(workspaceSchema), { errors: false })
});

export const actions: Actions = {
	async default({ request }) {
		const form = await superValidate(request, zod4(workspaceSchema));
		if (!form.valid) return fail(400, { form });
		if (RESERVED.includes(form.data.slug)) return setError(form, 'slug', 'This address is taken');
		settings.workspace = form.data;
		return message(form, 'The workspace is saved');
	}
};
