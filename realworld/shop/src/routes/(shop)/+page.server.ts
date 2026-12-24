import { categories, featured, newest } from '#lib/server/catalogue.ts';
import type { PageServerLoad } from './$types';

const covers: Record<string, string> = {
	jackets: 'rondane-shell-fjord',
	knitwear: 'folldal-fair-isle-berry',
	shirts: 'otta-overshirt-ochre',
	bags: 'mjosa-duffel-clay',
	accessories: 'fell-beanie-ochre'
};

export const load: PageServerLoad = () => {
	return {
		tiles: categories.map(({ slug, name }) => ({ slug, name, image: `/images/products/${covers[slug]}-front` })),
		bestsellers: featured(8),
		newest: newest(8)
	};
};
