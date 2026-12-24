import { fail, redirect } from '@sveltejs/kit';
import { contactSchema, countries, fieldErrors, readDraft, writeDraft } from '#lib/server/checkout.ts';
import { subscribe } from '#lib/server/newsletter.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies }) => {
	return {
		contact: readDraft(cookies).contact,
		countries: countries.map(({ code, name }) => ({ value: code, label: name }))
	};
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const values = Object.fromEntries(await request.formData()) as Record<string, string>;
		const { success, data, error } = contactSchema.safeParse(values);
		if (!success) return fail(400, { values, errors: fieldErrors(error) });

		const { newsletter, ...contact } = data;
		if (newsletter) subscribe(contact.email);
		writeDraft(cookies, { ...readDraft(cookies), contact });
		redirect(303, '/checkout/delivery');
	}
};
