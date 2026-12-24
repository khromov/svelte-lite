import { error, fail } from '@sveltejs/kit';
import { message, superValidate } from 'sveltekit-superforms/server';
import { zod4 } from 'sveltekit-superforms/adapters';
import { customerSchema } from '#lib/schemas.js';
import { addNote, getCustomer, getCustomerDetails, updateCustomer } from '#lib/server/store.js';
import type { Actions, PageServerLoad } from './$types';

function find(id: string) {
	const customer = getCustomer(id);
	if (!customer) error(404, 'There is no such customer');
	return customer;
}

export const load: PageServerLoad = async ({ params }) => {
	const customer = find(params.id);
	const { name, domain, industry, plan, status, seats, ownerId, renewsAt } = customer;
	return {
		title: customer.name,
		customer,
		...getCustomerDetails(customer),
		form: await superValidate({ name, domain, industry, plan, status, seats, ownerId, renewsAt }, zod4(customerSchema), { errors: false })
	};
};

export const actions: Actions = {
	async update({ params, request }) {
		const customer = find(params.id);
		const form = await superValidate(request, zod4(customerSchema));
		if (!form.valid) return fail(400, { form });
		updateCustomer(customer, form.data);
		return message(form, 'The changes are saved');
	},

	async note({ params, request, locals }) {
		const customer = find(params.id);
		const body = String((await request.formData()).get('body') ?? '').trim();
		if (!body) return fail(400, { noteError: 'Write something first' });
		if (body.length > 500) return fail(400, { noteError: 'Keep it under 500 characters', body });
		addNote(customer, locals.member!.id, body);
		return { noted: true };
	}
};
