import type { Discount } from '../types.ts';

const discounts: Discount[] = [
	{ code: 'WINTER15', label: '15% off everything', fraction: 0.15, freeShipping: false },
	{ code: 'WELCOME10', label: '10% off your first order', fraction: 0.1, freeShipping: false },
	{ code: 'FREESHIP', label: 'Free standard shipping', fraction: 0, freeShipping: true }
];

export function findDiscount(code: string | undefined): Discount | null {
	return discounts.find((discount) => discount.code === code?.trim().toUpperCase()) ?? null;
}
