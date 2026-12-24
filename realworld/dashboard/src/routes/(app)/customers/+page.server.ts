import { fail, redirect } from '@sveltejs/kit';
import { superValidate } from 'sveltekit-superforms/server';
import { zod4 } from 'sveltekit-superforms/adapters';
import { newCustomerSchema } from '#lib/schemas.js';
import { createCustomer, deleteCustomers, getCustomer, getMember, listCustomers, updateCustomer } from '#lib/server/store.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({
	title: 'Customers',
	customers: listCustomers().map(({ contacts: _, ...customer }) => customer),
	form: await superValidate({ ownerId: locals.member?.id }, zod4(newCustomerSchema), { errors: false })
});

export const actions: Actions = {
	async create({ request }) {
		const form = await superValidate(request, zod4(newCustomerSchema));
		if (!form.valid) return fail(400, { form });
		const customer = createCustomer(form.data);
		redirect(303, `/customers/${customer.id}`);
	},

	async assign({ request }) {
		const data = await request.formData();
		const ids = data.getAll('ids').map(String);
		const owner = getMember(String(data.get('ownerId')));
		if (!owner) return fail(400, { message: 'Pick a member of the team' });

		for (const id of ids) {
			const customer = getCustomer(id);
			if (customer) updateCustomer(customer, { ownerId: owner.id });
		}
		return { count: ids.length };
	},

	async delete({ request }) {
		const ids = (await request.formData()).getAll('ids').map(String);
		deleteCustomers(ids);
		return { count: ids.length };
	}
};
