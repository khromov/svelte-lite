import type { Colour } from './types.ts';

export interface FilterValues {
	colours: string[];
	sizes: string[];
	/** In euros */
	min: number | null;
	max: number | null;
	sort: string;
}

export interface Facets {
	colours: Array<Colour & { count: number }>;
	sizes: Array<{ id: string; count: number }>;
	price: { min: number; max: number };
}

/** The filters as the query string of a category page. The page number goes back to the first */
export function toSearch({ colours, sizes, min, max, sort }: FilterValues) {
	const params = new URLSearchParams();
	for (const colour of colours) params.append('colour', colour);
	for (const size of sizes) params.append('size', size);
	if (min !== null) params.set('min', String(min));
	if (max !== null) params.set('max', String(max));
	if (sort !== 'featured') params.set('sort', sort);
	return params.size ? `?${params}` : '';
}
