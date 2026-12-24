import type { View } from './types.ts';

export const WIDTHS = [400, 800] as const;

export function productImage(slug: string, colour: string, view: View = 'front', width: (typeof WIDTHS)[number] = 400) {
	return `/images/products/${slug}-${colour}-${view}-${width}.webp`;
}

export function productSrcset(slug: string, colour: string, view: View = 'front') {
	return WIDTHS.map((width) => `${productImage(slug, colour, view, width)} ${width}w`).join(', ');
}
