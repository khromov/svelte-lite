export type CategorySlug = 'shirts' | 'knitwear' | 'jackets' | 'bags' | 'accessories';

export interface Category {
	slug: CategorySlug;
	name: string;
	description: string;
}

export interface Colour {
	id: string;
	name: string;
	hex: string;
}

export interface Variant {
	sku: string;
	colour: string;
	size: string;
	/** In cents */
	price: number;
	/** The price before the sale, in cents */
	compareAt: number | null;
	stock: number;
}

export type View = 'front' | 'back' | 'detail';

export type Badge = 'New' | 'Bestseller' | 'Sale';

export interface Product {
	slug: string;
	name: string;
	category: CategorySlug;
	tagline: string;
	description: string;
	material: string;
	features: string[];
	care: string[];
	colours: Colour[];
	sizes: string[];
	variants: Variant[];
	views: View[];
	badge: Badge | null;
	rating: number;
	reviewCount: number;
}

/** What a product card needs */
export interface ProductSummary {
	slug: string;
	name: string;
	tagline: string;
	colours: Colour[];
	badge: Badge | null;
	/** The lowest price of its variants */
	price: number;
	compareAt: number | null;
	/** Whether some variants cost more */
	priceVaries: boolean;
	soldOut: boolean;
	rating: number;
	reviewCount: number;
}

export interface Review {
	id: string;
	author: string;
	rating: number;
	title: string;
	body: string;
	/** ISO date */
	date: string;
	verified: boolean;
}

export interface CartLine {
	sku: string;
	slug: string;
	name: string;
	colour: Colour;
	size: string;
	price: number;
	compareAt: number | null;
	stock: number;
	quantity: number;
}

export interface Discount {
	code: string;
	label: string;
	/** Fraction taken off the products */
	fraction: number;
	freeShipping: boolean;
}

export interface Totals {
	count: number;
	subtotal: number;
	discount: number;
	shipping: number;
	/** Included in the total */
	vat: number;
	total: number;
}

export interface ShippingMethod {
	id: string;
	name: string;
	description: string;
	price: number;
}

export interface Suggestions {
	query: string;
	products: Array<Pick<ProductSummary, 'slug' | 'name' | 'price' | 'colours'> & { category: string }>;
	categories: Array<Pick<Category, 'slug' | 'name'>>;
}

export interface Address {
	firstName: string;
	lastName: string;
	address: string;
	apartment: string;
	postcode: string;
	city: string;
	country: string;
	phone: string;
}

export interface Order {
	id: string;
	number: string;
	email: string;
	address: Address;
	shippingMethod: ShippingMethod;
	delivery: string;
	lines: CartLine[];
	discount: Discount | null;
	totals: Totals;
	cardLast4: string;
}
