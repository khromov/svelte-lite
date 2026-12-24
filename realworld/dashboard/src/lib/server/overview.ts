import { FIRST_DAY, addDays, daysBetween, type DateRange } from '#lib/dates.js';
import { keysOf, PLANS } from '#lib/labels.js';
import type { IsoDate, Kpi, MovementPoint, RevenuePoint } from '#lib/types.js';
import { customers, movements, revenue, trials } from './seed';

const at = (date: IsoDate) => Math.max(0, Math.min(revenue.length - 1, daysBetween(FIRST_DAY, date)));
const within = <T>(series: T[], { from, to }: DateRange) => series.slice(at(from), at(to) + 1);
const sum = <T>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0);
const total = (point: RevenuePoint) => sum(keysOf(PLANS), (plan) => point[plan]);
const relative = (now: number, before: number) => (before === 0 ? 0 : ((now - before) / before) * 100);

/** At most `count` values, evenly spread and including the last */
function sample(values: number[], count = 16) {
	if (values.length <= count) return values;
	return Array.from({ length: count }, (_, i) => values[Math.round((i * (values.length - 1)) / (count - 1))]);
}

/** Days for a month, weeks for a quarter, months beyond that */
export function stepOf(range: DateRange) {
	const days = daysBetween(range.from, range.to) + 1;
	return days <= 31 ? 1 : days <= 120 ? 7 : 30;
}

function buckets<T>(items: T[], size: number) {
	const result: T[][] = [];
	// from the end, so that the last bucket is a full one
	for (let end = items.length; end > 0; end -= size) result.unshift(items.slice(Math.max(0, end - size), end));
	return result;
}

/** Customers with a subscription at the end of a day, counted back from those of today */
const counts = (() => {
	const result = Array<number>(movements.length);
	let count = customers.filter((c) => c.status === 'active' || c.status === 'past_due').length;
	for (let i = movements.length - 1; i >= 0; i--) {
		result[i] = count;
		count = Math.max(20, count - Math.round((movements[i].joined - movements[i].churned) * 0.18));
	}
	return result;
})();

export function getOverview(range: DateRange) {
	const days = daysBetween(range.from, range.to) + 1;
	const before: DateRange = { from: addDays(range.from, -days), to: addDays(range.from, -1) };
	const step = stepOf(range);

	const points = within(revenue, range);
	const moved = within(movements, range);
	const movedBefore = within(movements, before);
	const tried = within(trials, range);
	const triedBefore = within(trials, before);

	const rate = (part: number, whole: number) => (whole === 0 ? 0 : (part / whole) * 100);
	const conversion = (items: typeof trials) => rate(sum(items, (t) => t.converted), sum(items, (t) => t.started));
	const churnRate = (items: MovementPoint[]) =>
		(rate(sum(items, (m) => m.churned), counts[at(range.to)]) / Math.max(1, items.length)) * 30 * 0.4;

	const lastRevenue = total(points[points.length - 1]);
	const lastCount = counts[at(range.to)];

	const kpis: Kpi[] = [
		{
			key: 'mrr',
			label: 'Monthly recurring revenue',
			value: lastRevenue,
			format: 'currency',
			change: relative(lastRevenue, total(revenue[at(before.to)])),
			higherIsBetter: true,
			trend: sample(points.map(total))
		},
		{
			key: 'customers',
			label: 'Paying customers',
			value: lastCount,
			format: 'number',
			change: relative(lastCount, counts[at(before.to)]),
			higherIsBetter: true,
			trend: sample(within(counts, range))
		},
		{
			key: 'conversion',
			label: 'Trial conversion',
			value: conversion(tried),
			format: 'percent',
			change: conversion(tried) - conversion(triedBefore),
			higherIsBetter: true,
			trend: sample(buckets(tried, Math.max(2, Math.round(days / 12))).map(conversion))
		},
		{
			key: 'churn',
			label: 'Monthly churn',
			value: churnRate(moved),
			format: 'percent',
			change: churnRate(moved) - churnRate(movedBefore),
			higherIsBetter: false,
			trend: sample(buckets(moved, Math.max(2, Math.round(days / 12))).map(churnRate))
		}
	];

	return {
		step,
		kpis,
		revenue: buckets(points, step).map((bucket) => bucket[bucket.length - 1]),
		movements: buckets(moved, step).map((bucket) => ({
			date: bucket[0].date,
			joined: sum(bucket, (m) => m.joined),
			churned: sum(bucket, (m) => m.churned)
		}))
	};
}

/** What the revenue of today is made of */
export function getIndustries() {
	const byIndustry = new Map<string, number>();
	for (const { industry, mrr } of customers) byIndustry.set(industry, (byIndustry.get(industry) ?? 0) + mrr);
	return [...byIndustry].map(([industry, mrr]) => ({ industry, mrr })).sort((a, b) => b.mrr - a.mrr);
}
