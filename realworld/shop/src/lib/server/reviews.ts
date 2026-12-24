import type { Review } from '../types.ts';
import { catalogue } from './products.ts';

type Seed = [author: string, rating: number, title: string, body: string];

const general: Seed[] = [
	['Ingrid S.', 5, 'Exactly as described', 'Arrived in two days, looks like the pictures and feels better than I expected. The colour is a touch darker in daylight.'],
	['Marek', 4, 'Very good, small remark', 'Great quality and well thought out. I would have liked a slightly longer version, but that is a matter of taste.'],
	['Sofia L.', 5, 'Bought a second one', 'After a month of daily use I ordered it again in another colour. That says enough.'],
	['Tom Achterberg', 4, 'Solid', 'No loose threads, no smell out of the bag, no surprises. Shipping to the Netherlands took three days.'],
	['Nora', 5, 'A present that went down well', 'Gave it to my father, who never likes anything. He has not taken it off since Sunday.'],
	['J. Virtanen', 3, 'Good product, slow delivery', 'The product itself is fine, but it was stuck in transit for a week. Customer service was friendly about it.'],
	['Amélie R.', 5, 'Worth the price', 'I hesitated because of the price. You notice where the money went as soon as you hold it.'],
	['Petter', 4, 'Better after a few weeks', 'A bit stiff at first. It has softened up nicely and I now reach for it without thinking.']
];

const clothing: Seed[] = [
	['Hanne K.', 5, 'Fits like it was made for me', 'I am 172 cm and wear a M. The sleeves are finally long enough, and the shoulders sit where they should.'],
	['Oskar', 4, 'Runs a little large', 'I normally take an L and went down to M after reading the other reviews. Good advice, and the exchange was free.'],
	['Bea Lindqvist', 5, 'Three winters and counting', 'Mine is from the first batch. One repaired seam, done by their workshop for free, and otherwise as new.'],
	['Daniel M.', 5, 'My most worn item', 'Office, hut, plane, repeat. It does not look like outdoor gear, which is the point for me.'],
	['Élodie', 2, 'Not my size after all', 'Nice material, but too wide at the hips for me. I sent it back and the refund came quickly.'],
	['Knut Arne', 4, 'Does what it should', 'Used it on Besseggen in wind and light rain. Stayed comfortable the whole way, and dried overnight in the hut.'],
	['Priya N.', 5, 'The colour is wonderful', 'Photos do not do it justice. I get asked where it is from at least once a week.']
];

const gear: Seed[] = [
	['Lars', 5, 'Survived a month of trains', 'Dragged it through eleven stations. A few scuffs, no damage, and all the buckles still click.'],
	['Miriam', 4, 'Clever details', 'You notice that somebody used this before selling it. Everything is where the hand expects it.'],
	['Tomasz W.', 5, 'Dry inside', 'Two hours of sideways rain on the bike, and everything inside was dry. That is all I ask for.'],
	['Eva', 3, 'Good, with one wish', 'Nice material and stitching. I miss one more small pocket on the inside for a key.']
];

const small: Seed[] = [
	['Åse', 5, 'Warm without the itch', 'I cannot stand most wool, and this one I forget that I am wearing. Washes well too.'],
	['Felix', 4, 'Good value', 'Not the cheapest, but the last ones I bought were cheaper and lasted half a season.'],
	['Runa', 5, 'Stocking filler of the year', 'Bought six for the whole family. Everybody asked for the link.']
];

function hash(text: string) {
	let h = 5381;
	for (const char of text) h = Math.imul(h, 33) ^ char.charCodeAt(0);
	return h >>> 0;
}

/** A few reviews for each product, the same after every start of the server */
function seed(slug: string, category: string): Review[] {
	const pool = [
		...(category === 'bags' ? gear : category === 'accessories' ? small : clothing),
		...general
	];
	const start = hash(slug);
	const count = 4 + (start % 6);
	const step = [1, 2, 4, 7][start % 4];

	const picked: Seed[] = [];
	for (let i = 0; picked.length < Math.min(count, pool.length); i++) {
		const candidate = pool[(start + i * step + Math.floor(i / pool.length)) % pool.length];
		if (!picked.includes(candidate)) picked.push(candidate);
	}

	return picked
		.map(([author, rating, title, body], i) => ({
			id: `${slug}-${i + 1}`,
			author,
			rating,
			title,
			body,
			date: new Date(Date.UTC(2026, 10, 28 - ((start >>> 3) % 9) - i * (11 + (start % 13)))).toISOString().slice(0, 10),
			verified: (start + i) % 5 !== 0
		}))
		.sort((a, b) => b.date.localeCompare(a.date));
}

const reviews = new Map(catalogue.map(({ slug, category }) => [slug, seed(slug, category)]));

export function reviewsOf(slug: string): Review[] {
	return reviews.get(slug) ?? [];
}

export function ratingOf(slug: string) {
	const all = reviewsOf(slug);
	const sum = all.reduce((total, { rating }) => total + rating, 0);
	return { rating: all.length ? Math.round((sum / all.length) * 10) / 10 : 0, reviewCount: all.length };
}

export function addReview(slug: string, review: Pick<Review, 'author' | 'rating' | 'title' | 'body'>, date: string) {
	const all = reviewsOf(slug);
	all.unshift({ ...review, id: `${slug}-${all.length + 1}`, date, verified: false });
}
