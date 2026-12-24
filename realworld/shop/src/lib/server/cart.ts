import type { Cookies } from '@sveltejs/kit';
import { CART_COOKIE, DISCOUNT_COOKIE, parseCart, serializeCart } from '../cookies.ts';
import { MAX_QUANTITY } from '../pricing.ts';
import type { CartLine, Discount } from '../types.ts';
import { variantBySku } from './catalogue.ts';
import { findDiscount } from './discounts.ts';

const options = { path: '/', httpOnly: false, secure: false, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30 } as const;

export function cartLine(sku: string, quantity: number): CartLine | null {
	const found = variantBySku(sku);
	if (!found || found.variant.stock === 0) return null;
	const { entry, variant } = found;
	return {
		sku,
		slug: entry.slug,
		name: entry.name,
		colour: entry.colours.find(({ id }) => id === variant.colour)!,
		size: variant.size,
		price: variant.price,
		compareAt: variant.compareAt,
		stock: variant.stock,
		quantity: Math.min(quantity, variant.stock, MAX_QUANTITY)
	};
}

/** The cart of a visitor. Prices and stock are those of now, whatever the cookie is from */
export function readCart(cookies: Cookies): { lines: CartLine[]; discount: Discount | null } {
	return {
		lines: parseCart(cookies.get(CART_COOKIE)).flatMap(({ sku, quantity }) => cartLine(sku, quantity) ?? []),
		discount: findDiscount(cookies.get(DISCOUNT_COOKIE))
	};
}

export function writeCart(cookies: Cookies, lines: Array<{ sku: string; quantity: number }>) {
	cookies.set(CART_COOKIE, serializeCart(lines), options);
}

export function writeDiscount(cookies: Cookies, discount: Discount) {
	cookies.set(DISCOUNT_COOKIE, discount.code, options);
}

export function clearCart(cookies: Cookies) {
	cookies.delete(CART_COOKIE, { path: '/' });
	cookies.delete(DISCOUNT_COOKIE, { path: '/' });
}
