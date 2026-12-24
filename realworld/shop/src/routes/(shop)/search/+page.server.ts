import { featured, search } from '#lib/server/catalogue.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const query = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
	const products = search(query);
	return { query, products, instead: products.length ? [] : featured(4) };
};
