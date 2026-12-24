import { categories } from '#lib/server/catalogue.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => {
	return { categories: categories.map(({ slug, name }) => ({ slug, name })) };
};
