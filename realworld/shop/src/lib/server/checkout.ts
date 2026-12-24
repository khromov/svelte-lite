import type { Cookies } from '@sveltejs/kit';
import { z } from 'zod';
import type { Address, ShippingMethod } from '../types.ts';

/** The shop does not have a clock of its own: a fixed day, so that every visit gives the same pages */
export const TODAY = '2026-12-01';

export const countries = [
	{ code: 'AT', name: 'Austria', postcode: /^\d{4}$/, example: '1010' },
	{ code: 'BE', name: 'Belgium', postcode: /^\d{4}$/, example: '1000' },
	{ code: 'DK', name: 'Denmark', postcode: /^\d{4}$/, example: '2100' },
	{ code: 'FI', name: 'Finland', postcode: /^\d{5}$/, example: '00100' },
	{ code: 'FR', name: 'France', postcode: /^\d{5}$/, example: '75011' },
	{ code: 'DE', name: 'Germany', postcode: /^\d{5}$/, example: '10115' },
	{ code: 'NL', name: 'Netherlands', postcode: /^\d{4} ?[A-Z]{2}$/i, example: '1012 AB' },
	{ code: 'NO', name: 'Norway', postcode: /^\d{4}$/, example: '0150' },
	{ code: 'SE', name: 'Sweden', postcode: /^\d{3} ?\d{2}$/, example: '111 22' }
];

const express = new Set(['DK', 'NO', 'SE']);

export function shippingMethods(country: string): Array<ShippingMethod & { delivery: string }> {
	const near = express.has(country);
	return [
		{
			id: 'standard',
			name: 'Standard',
			description: near ? '2–4 working days' : '4–6 working days',
			price: 690,
			delivery: near ? '3–7 December' : '7–9 December'
		},
		{ id: 'pickup', name: 'Pick-up point', description: 'At a shop near you', price: 490, delivery: near ? '3–4 December' : '7–8 December' },
		{
			id: 'express',
			name: 'Express',
			description: near ? 'Next working day before 18:00' : '2 working days',
			price: 1690,
			delivery: near ? '2 December' : '3 December'
		}
	];
}

const required = (message: string) => z.string().trim().min(1, message).max(120, 'That is too long');

export const contactSchema = z
	.object({
		email: z.string().trim().pipe(z.email('Enter an email address, like name@example.com')),
		newsletter: z.literal('on').optional(),
		firstName: required('Enter your first name'),
		lastName: required('Enter your last name'),
		address: required('Enter your street and house number'),
		apartment: z.string().trim().max(120).default(''),
		postcode: required('Enter your postcode'),
		city: required('Enter your city'),
		country: z.enum(countries.map(({ code }) => code), 'Choose a country'),
		phone: z
			.string()
			.trim()
			.regex(/^(\+?[\d ()-]{6,20})?$/, 'Enter a phone number, or leave it empty')
			.default('')
	})
	.superRefine(({ country, postcode }, context) => {
		const { postcode: pattern, name, example } = countries.find(({ code }) => code === country)!;
		if (!pattern.test(postcode)) {
			context.addIssue({ code: 'custom', path: ['postcode'], message: `Postcodes in ${name} look like ${example}` });
		}
	});

export const shippingSchema = z.object({
	method: z.enum(['standard', 'pickup', 'express'], 'Choose how we send your order'),
	note: z.string().trim().max(200, 'Keep it under 200 characters').default('')
});

/** The check that catches a mistyped card number */
function luhn(digits: string) {
	let sum = 0;
	for (let i = 0; i < digits.length; i++) {
		let digit = Number(digits[digits.length - 1 - i]);
		if (i % 2 && (digit *= 2) > 9) digit -= 9;
		sum += digit;
	}
	return sum % 10 === 0;
}

export const paymentSchema = z.object({
	cardName: required('Enter the name on the card'),
	cardNumber: z
		.string()
		.transform((value) => value.replace(/\D/g, ''))
		.pipe(z.string().min(13, 'Enter the full card number').max(19, 'Enter the full card number').refine(luhn, 'This card number is not valid')),
	expiry: z
		.string()
		.trim()
		.regex(/^(0[1-9]|1[0-2]) ?\/ ?\d{2}$/, 'Use MM / YY')
		.refine((value) => {
			const [month, year] = value.split('/').map((part) => part.trim());
			return `20${year}-${month}` >= TODAY.slice(0, 7);
		}, 'This card has expired'),
	cvc: z.string().trim().regex(/^\d{3,4}$/, 'Enter the 3 or 4 digits'),
	terms: z.literal('on', 'Accept the terms to place your order')
});

export type Contact = Address & { email: string };

export interface Draft {
	contact?: Contact;
	method?: string;
	note?: string;
}

const DRAFT_COOKIE = 'checkout';

/** What was filled in so far, kept in a cookie that only the server reads */
export function readDraft(cookies: Cookies): Draft {
	try {
		return JSON.parse(cookies.get(DRAFT_COOKIE) ?? '{}');
	} catch {
		return {};
	}
}

export function writeDraft(cookies: Cookies, draft: Draft) {
	cookies.set(DRAFT_COOKIE, JSON.stringify(draft), { path: '/checkout', sameSite: 'lax', maxAge: 60 * 60 * 24 });
}

export function clearDraft(cookies: Cookies) {
	cookies.delete(DRAFT_COOKIE, { path: '/checkout' });
}

/** The first message for each field */
export function fieldErrors(error: z.ZodError): Record<string, string> {
	const result: Record<string, string> = {};
	for (const { path, message } of error.issues) result[String(path[0])] ??= message;
	return result;
}
