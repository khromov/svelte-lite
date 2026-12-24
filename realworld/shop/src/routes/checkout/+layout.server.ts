import { redirect } from '@sveltejs/kit';
import { totals } from '#lib/pricing.ts';
import { readCart } from '#lib/server/cart.ts';
import { readDraft, shippingMethods } from '#lib/server/checkout.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies, url }) => {
	const { lines, discount } = readCart(cookies);
	if (!lines.length) redirect(303, '/cart');

	// runs again for each step
	const { contact, method } = readDraft(cookies);
	const chosen = url.pathname === '/checkout/details' ? undefined : shippingMethods(contact?.country ?? 'NO').find(({ id }) => id === method);
	return { order: { lines, discount, totals: totals(lines, discount, chosen?.price) } };
};
