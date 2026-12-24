import type { Category, Product, ProductSummary, Suggestions } from '../types.ts';
import { catalogue, categories, type CatalogueEntry } from './products.ts';
import { ratingOf } from './reviews.ts';

export { categories };

const PAGE_SIZE = 9;

export const sorts = [
	{ id: 'featured', name: 'Featured' },
	{ id: 'newest', name: 'Newest' },
	{ id: 'price-asc', name: 'Price, low to high' },
	{ id: 'price-desc', name: 'Price, high to low' },
	{ id: 'rating', name: 'Best rated' }
] as const;

export type Sort = (typeof sorts)[number]['id'];

const lowest = (entry: CatalogueEntry) => Math.min(...entry.variants.map(({ price }) => price));

export function summarize(entry: CatalogueEntry): ProductSummary {
	const price = lowest(entry);
	const cheapest = entry.variants.find((variant) => variant.price === price)!;
	return {
		slug: entry.slug,
		name: entry.name,
		tagline: entry.tagline,
		colours: entry.colours,
		badge: entry.badge,
		price,
		compareAt: cheapest.compareAt,
		priceVaries: entry.variants.some((variant) => variant.price !== price),
		soldOut: entry.variants.every(({ stock }) => stock === 0),
		...ratingOf(entry.slug)
	};
}

export function categoryBySlug(slug: string): Category | undefined {
	return categories.find((category) => category.slug === slug);
}

export function productBySlug(slug: string): Product | undefined {
	const entry = catalogue.find((entry) => entry.slug === slug);
	if (!entry) return;
	const { kind: _kind, age: _age, rank: _rank, ...product } = entry;
	return { ...product, ...ratingOf(slug) };
}

export function productsBySlug(slugs: string[]): ProductSummary[] {
	return slugs.flatMap((slug) => {
		const entry = catalogue.find((entry) => entry.slug === slug);
		return entry ? [summarize(entry)] : [];
	});
}

export function variantBySku(sku: string) {
	const entry = catalogue.find(({ slug }) => sku.startsWith(slug + '.'));
	const variant = entry?.variants.find((variant) => variant.sku === sku);
	return entry && variant ? { entry, variant } : undefined;
}

export function featured(count: number): ProductSummary[] {
	return [...catalogue].sort((a, b) => a.rank - b.rank).slice(0, count).map(summarize);
}

export function newest(count: number): ProductSummary[] {
	return [...catalogue].sort((a, b) => a.age - b.age).slice(0, count).map(summarize);
}

export function related(slug: string, count: number): ProductSummary[] {
	const entry = catalogue.find((entry) => entry.slug === slug);
	return catalogue
		.filter((other) => other.slug !== slug)
		.sort((a, b) => {
			const same = Number(b.category === entry?.category) - Number(a.category === entry?.category);
			return same || a.rank - b.rank;
		})
		.slice(0, count)
		.map(summarize);
}

export interface Query {
	category?: string;
	colours: string[];
	sizes: string[];
	min: number | null;
	max: number | null;
	sort: Sort;
	page: number;
}

/** Reads filters from the URL. What does not make sense is left out instead of failing */
export function parseQuery(params: URLSearchParams): Omit<Query, 'category'> {
	const euros = (name: string) => {
		const value = Number(params.get(name));
		return params.get(name) && Number.isFinite(value) && value >= 0 ? value : null;
	};
	return {
		colours: params.getAll('colour'),
		sizes: params.getAll('size'),
		min: euros('min'),
		max: euros('max'),
		sort: sorts.find(({ id }) => id === params.get('sort'))?.id ?? 'featured',
		page: Math.max(1, Math.floor(Number(params.get('page'))) || 1)
	};
}

const orders: Record<Sort, (a: CatalogueEntry, b: CatalogueEntry) => number> = {
	featured: (a, b) => a.rank - b.rank,
	newest: (a, b) => a.age - b.age,
	'price-asc': (a, b) => lowest(a) - lowest(b) || a.rank - b.rank,
	'price-desc': (a, b) => lowest(b) - lowest(a) || a.rank - b.rank,
	rating: (a, b) => ratingOf(b.slug).rating - ratingOf(a.slug).rating || a.rank - b.rank
};

const ALPHA_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const sizeOrder = (size: string) => {
	const i = ALPHA_SIZES.indexOf(size);
	return i >= 0 ? i : 100 + (parseInt(size) || 1000);
};

export function list(query: Query) {
	const { category, colours, sizes, min, max, sort } = query;
	const scope = catalogue.filter((entry) => !category || entry.category === category);

	/** Whether a product has a variant that fits all filters, apart from the one left out */
	const matches = (entry: CatalogueEntry, except?: 'colour' | 'size') =>
		entry.variants.some(
			(variant) =>
				(except === 'colour' || !colours.length || colours.includes(variant.colour)) &&
				(except === 'size' || !sizes.length || (sizes.includes(variant.size) && variant.stock > 0)) &&
				(min === null || variant.price >= min * 100) &&
				(max === null || variant.price <= max * 100)
		);

	const found = scope.filter((entry) => matches(entry)).sort(orders[sort]);
	const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
	const page = Math.min(query.page, pages);

	const allColours = new Map(scope.flatMap((entry) => entry.colours).map((colour) => [colour.id, colour]));
	const allSizes = [...new Set(scope.flatMap((entry) => entry.sizes))].sort((a, b) => sizeOrder(a) - sizeOrder(b));
	const prices = scope.flatMap((entry) => entry.variants.map(({ price }) => price / 100));

	return {
		products: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((entry) => {
			const summary = summarize(entry);
			// show the colour that was asked for
			const first = summary.colours.filter(({ id }) => colours.includes(id));
			return { ...summary, colours: [...first, ...summary.colours.filter((colour) => !first.includes(colour))] };
		}),
		total: found.length,
		page,
		pages,
		facets: {
			colours: [...allColours.values()].map((colour) => ({
				...colour,
				count: scope.filter(
					(entry) => entry.colours.some(({ id }) => id === colour.id) && matches(entry, 'colour')
				).length
			})),
			sizes: allSizes.map((size) => ({
				id: size,
				count: scope.filter((entry) => entry.sizes.includes(size) && matches(entry, 'size')).length
			})),
			price: { min: Math.floor(Math.min(...prices) / 10) * 10, max: Math.ceil(Math.max(...prices) / 10) * 10 }
		}
	};
}

const plain = (text: string) =>
	text
		.toLowerCase()
		.replaceAll('ø', 'o')
		.replaceAll('å', 'a')
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '');

/** Products in which every word turns up, those with it in the name first */
export function search(text: string): ProductSummary[] {
	const words = plain(text).split(/\s+/).filter(Boolean);
	if (!words.length) return [];

	return catalogue
		.map((entry) => {
			const name = plain(entry.name);
			const rest = plain(
				[entry.tagline, entry.category, categoryBySlug(entry.category)?.name, entry.material, ...entry.colours.map((c) => c.name)].join(' ')
			);
			let score = 0;
			for (const word of words) {
				if (name.startsWith(word)) score += 8;
				else if (name.includes(' ' + word)) score += 6;
				else if (name.includes(word)) score += 4;
				else if (rest.includes(word)) score += 1;
				else return { entry, score: 0 };
			}
			return { entry, score };
		})
		.filter(({ score }) => score > 0)
		.sort((a, b) => b.score - a.score || a.entry.rank - b.entry.rank)
		.map(({ entry }) => summarize(entry));
}

export function suggest(text: string): Suggestions {
	const wanted = plain(text).trim();
	return {
		query: text,
		products: search(text)
			.slice(0, 5)
			.map(({ slug, name, price, colours }) => ({
				slug,
				name,
				price,
				colours: colours.slice(0, 1),
				category: categoryBySlug(catalogue.find((entry) => entry.slug === slug)!.category)!.name
			})),
		categories: wanted
			? categories
					.filter(({ name }) => plain(name).split(/\W+/).some((word) => word.startsWith(wanted)))
					.map(({ slug, name }) => ({ slug, name }))
			: []
	};
}
