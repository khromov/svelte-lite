import type { CartLine, Discount, Totals } from './types.ts';

/** In cents */
export const FREE_SHIPPING_FROM = 15000;
export const STANDARD_SHIPPING = 690;
export const MAX_QUANTITY = 10;

/** The prices of a cart. Runs on the server for orders, and in the browser for the drawer */
export function totals(
	lines: Array<Pick<CartLine, 'price' | 'quantity'>>,
	discount: Discount | null,
	shippingPrice = STANDARD_SHIPPING
): Totals {
	const count = lines.reduce((sum, { quantity }) => sum + quantity, 0);
	const subtotal = lines.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
	const off = Math.round(subtotal * (discount?.fraction ?? 0));
	const free = discount?.freeShipping || subtotal - off >= FREE_SHIPPING_FROM;
	const shipping = !count || (free && shippingPrice === STANDARD_SHIPPING) ? 0 : shippingPrice;
	const total = subtotal - off + shipping;
	return { count, subtotal, discount: off, shipping, vat: Math.round(total - total / 1.25), total };
}
