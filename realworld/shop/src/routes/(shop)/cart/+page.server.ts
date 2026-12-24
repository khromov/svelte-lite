import { fail, redirect } from '@sveltejs/kit';
import { productBySlug } from '#lib/server/catalogue.ts';
import { readCart, writeCart, writeDiscount } from '#lib/server/cart.ts';
import { findDiscount } from '#lib/server/discounts.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	/** For a browser without JavaScript. With it, the cart is changed in the browser */
	add: async ({ request, cookies }) => {
		const data = await request.formData();
		const variant = productBySlug(String(data.get('product')))?.variants.find(
			({ colour, size }) => colour === data.get('colour') && size === (data.get('size') ?? 'One size')
		);
		if (!variant) return fail(400, { message: 'Go back and choose a size' });

		const { lines } = readCart(cookies);
		const quantity = Math.max(1, Number(data.get('quantity')) || 1);
		const existing = lines.find(({ sku }) => sku === variant.sku);
		if (existing) existing.quantity += quantity;
		writeCart(cookies, existing ? lines : [...lines, { sku: variant.sku, quantity }]);
		redirect(303, '/cart');
	},

	discount: async ({ request, cookies }) => {
		const code = String((await request.formData()).get('code') ?? '').trim();
		const discount = findDiscount(code);
		if (!discount) return fail(400, { message: code ? `We do not know the code ${code.toUpperCase()}` : 'Enter a code' });

		writeDiscount(cookies, discount);
		return { discount };
	}
};
