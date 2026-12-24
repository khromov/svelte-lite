import { createContext } from 'svelte';
import { CART_COOKIE, DISCOUNT_COOKIE, serializeCart, writeCookie } from './cookies.ts';
import { MAX_QUANTITY, totals } from './pricing.ts';
import type { CartLine, Discount } from './types.ts';

/** What is in the cart. Starts as what the server read from the cookie, and writes every change back to it */
export class Cart {
	lines = $state<CartLine[]>([]);
	discount = $state<Discount | null>(null);
	/** Whether the drawer is open */
	open = $state(false);
	totals = $derived(totals(this.lines, this.discount));

	constructor({ lines, discount }: { lines: CartLine[]; discount: Discount | null }) {
		this.lines = lines;
		this.discount = discount;
	}

	#save() {
		writeCookie(CART_COOKIE, serializeCart(this.lines));
	}

	#limit(line: CartLine) {
		return Math.min(line.stock, MAX_QUANTITY);
	}

	/** Returns whether there was enough in stock to add all of them */
	add(line: CartLine) {
		const existing = this.lines.find(({ sku }) => sku === line.sku);
		const wanted = (existing?.quantity ?? 0) + line.quantity;
		const quantity = Math.min(wanted, this.#limit(line));

		if (existing) existing.quantity = quantity;
		else this.lines.push({ ...line, quantity });

		this.#save();
		return quantity === wanted;
	}

	setQuantity(sku: string, quantity: number) {
		const line = this.lines.find((line) => line.sku === sku);
		if (!line) return;
		line.quantity = Math.max(1, Math.min(quantity, this.#limit(line)));
		this.#save();
	}

	/** Returns a function that puts the line back where it was */
	remove(sku: string) {
		const index = this.lines.findIndex((line) => line.sku === sku);
		const [line] = this.lines.splice(index, 1);
		this.#save();

		return () => {
			if (this.lines.some((line) => line.sku === sku)) return;
			this.lines.splice(index, 0, line);
			this.#save();
		};
	}

	/** Without the code when the server has set the cookie already */
	setDiscount(discount: Discount | null) {
		this.discount = discount;
		if (!discount) writeCookie(DISCOUNT_COOKIE, '');
	}

	clear() {
		this.lines = [];
		this.setDiscount(null);
		this.#save();
	}
}

export const [getCart, setCart] = createContext<Cart>();
