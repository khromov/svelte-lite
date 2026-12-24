import { TODAY, daysBetween, toDate } from './dates';
import type { IsoDate } from './types';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const compactCurrency = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	notation: 'compact',
	maximumFractionDigits: 1
});
const number = new Intl.NumberFormat('en-US');
const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const fullDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

export const formatCurrency = (value: number) => currency.format(value);
export const formatCompactCurrency = (value: number) => compactCurrency.format(value);
export const formatNumber = (value: number) => number.format(value);
export const formatPercent = (value: number, digits = 1) => `${value.toFixed(digits)}%`;

const asDate = (value: IsoDate | Date) => (typeof value === 'string' ? toDate(value) : value);

export const formatDay = (value: IsoDate | Date) => day.format(asDate(value));
export const formatDate = (value: IsoDate | Date) => fullDay.format(asDate(value));
export const formatMonth = (value: IsoDate | Date) => month.format(asDate(value));

export function formatRelative(date: IsoDate) {
	const days = daysBetween(date, TODAY);
	if (days === 0) return 'Today';
	if (days === 1) return 'Yesterday';
	if (days > 1 && days < 7) return `${days} days ago`;
	if (days === -1) return 'Tomorrow';
	if (days < 0 && days > -7) return `In ${-days} days`;
	return daysBetween(date, TODAY) > 300 || days < -300 ? formatDate(date) : formatDay(date);
}

export const initials = (name: string) =>
	name
		.split(/\s+/)
		.map((word) => word[0])
		.filter((_, i, all) => i === 0 || i === all.length - 1)
		.join('')
		.toUpperCase();
