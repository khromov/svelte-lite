import { createContext } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import { WISHLIST_COOKIE, writeCookie } from './cookies.ts';

export class Wishlist {
	#slugs: SvelteSet<string>;

	constructor(slugs: string[]) {
		this.#slugs = new SvelteSet(slugs);
	}

	get size() {
		return this.#slugs.size;
	}

	has(slug: string) {
		return this.#slugs.has(slug);
	}

	/** Returns whether it is on the list now */
	toggle(slug: string) {
		const added = !this.#slugs.has(slug);
		if (added) this.#slugs.add(slug);
		else this.#slugs.delete(slug);
		writeCookie(WISHLIST_COOKIE, [...this.#slugs].join(','));
		return added;
	}
}

export const [getWishlist, setWishlist] = createContext<Wishlist>();
