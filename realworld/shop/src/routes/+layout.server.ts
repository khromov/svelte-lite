import { WISHLIST_COOKIE } from '#lib/cookies.ts';
import { readCart } from '#lib/server/cart.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies }) => {
	return {
		cart: readCart(cookies),
		wishlist: (cookies.get(WISHLIST_COOKIE) ?? '').split(',').filter(Boolean)
	};
};
