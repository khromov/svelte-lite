import { fail, redirect } from '@sveltejs/kit';
import { totals } from '#lib/pricing.ts';
import { clearCart, readCart } from '#lib/server/cart.ts';
import { clearDraft, fieldErrors, paymentSchema, readDraft, shippingMethods } from '#lib/server/checkout.ts';
import { placeOrder } from '#lib/server/orders.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies }) => {
	const { contact, method } = readDraft(cookies);
	if (!contact) redirect(303, '/checkout/details');
	const chosen = shippingMethods(contact.country).find(({ id }) => id === method);
	if (!chosen) redirect(303, '/checkout/delivery');
	return { contact, method: chosen };
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const { contact, method } = readDraft(cookies);
		const { lines, discount } = readCart(cookies);
		const chosen = contact && shippingMethods(contact.country).find(({ id }) => id === method);
		if (!contact || !chosen || !lines.length) redirect(303, '/checkout');

		const { success, data, error } = paymentSchema.safeParse(Object.fromEntries(await request.formData()));
		if (!success) return fail(400, { errors: fieldErrors(error), message: undefined });
		// the test card of every payment provider that always declines
		if (data.cardNumber === '4000000000000002') return fail(402, { errors: {}, message: 'Your bank declined the payment. Try another card.' });

		const { email, ...address } = contact;
		const { delivery, ...shippingMethod } = chosen;
		const order = placeOrder({
			email,
			address,
			shippingMethod,
			delivery,
			lines,
			discount,
			totals: totals(lines, discount, chosen.price),
			cardLast4: data.cardNumber.slice(-4)
		});

		clearCart(cookies);
		clearDraft(cookies);
		redirect(303, `/order/${order.id}`);
	}
};
