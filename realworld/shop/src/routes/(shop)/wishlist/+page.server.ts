import { WISHLIST_COOKIE } from '#lib/cookies.ts';
import { productsBySlug } from '#lib/server/catalogue.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies }) => {
	return { products: productsBySlug((cookies.get(WISHLIST_COOKIE) ?? '').split(',').filter(Boolean)) };
};
