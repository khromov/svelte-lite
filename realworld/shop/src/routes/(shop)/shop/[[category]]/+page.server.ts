import { error } from '@sveltejs/kit';
import { categoryBySlug, list, parseQuery, sorts } from '#lib/server/catalogue.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url }) => {
	const category = params.category ? categoryBySlug(params.category) : null;
	if (category === undefined) error(404, `There is no category called “${params.category}”`);

	const { page: _page, ...filters } = parseQuery(url.searchParams);
	return {
		category,
		filters,
		sorts: sorts.map(({ id, name }) => ({ value: id, label: name })),
		...list({ ...filters, page: _page, category: category?.slug })
	};
};
