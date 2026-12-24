/** Cookies that the browser writes and the server reads, so that the first HTML has the cart in it */
export const CART_COOKIE = 'cart';
export const DISCOUNT_COOKIE = 'discount';
export const WISHLIST_COOKIE = 'wishlist';

const MONTH = 60 * 60 * 24 * 30;

/** `sku:quantity`, separated by commas */
export function serializeCart(lines: Array<{ sku: string; quantity: number }>) {
	return lines.map(({ sku, quantity }) => `${sku}:${quantity}`).join(',');
}

export function parseCart(value: string | undefined): Array<{ sku: string; quantity: number }> {
	return (value ?? '')
		.split(',')
		.map((part) => part.split(':'))
		.flatMap(([sku, quantity]) => (sku && Number(quantity) > 0 ? [{ sku, quantity: Math.floor(Number(quantity)) }] : []));
}

export function writeCookie(name: string, value: string) {
	document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${value ? MONTH : 0}; samesite=lax`;
}
