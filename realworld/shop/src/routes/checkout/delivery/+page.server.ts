import { fail, redirect } from '@sveltejs/kit';
import { countries, fieldErrors, readDraft, shippingMethods, shippingSchema, writeDraft } from '#lib/server/checkout.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies }) => {
	const { contact, method, note } = readDraft(cookies);
	if (!contact) redirect(303, '/checkout/details');
	return {
		contact,
		country: countries.find(({ code }) => code === contact.country)!.name,
		methods: shippingMethods(contact.country),
		method: method ?? 'standard',
		note: note ?? ''
	};
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const { success, data, error } = shippingSchema.safeParse(Object.fromEntries(await request.formData()));
		if (!success) return fail(400, { errors: fieldErrors(error) });

		writeDraft(cookies, { ...readDraft(cookies), ...data });
		redirect(303, '/checkout/payment');
	}
};
