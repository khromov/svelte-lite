import { FIRST_DAY, TODAY, daysBetween, isIsoDate, presetRange, type DateRange } from '#lib/dates.js';
import { getIndustries, getOverview } from '#lib/server/overview.js';
import { listActivities, listCustomers } from '#lib/server/store.js';
import type { PageServerLoad } from './$types';

/** The range in the URL if it is one that there is data for, otherwise the last 90 days */
function readRange(params: URLSearchParams): DateRange {
	const from = params.get('from');
	const to = params.get('to');
	if (isIsoDate(from) && isIsoDate(to) && from >= FIRST_DAY && to <= TODAY && daysBetween(from, to) >= 1) return { from, to };
	return presetRange(90);
}

export const load: PageServerLoad = ({ url }) => {
	const range = readRange(url.searchParams);

	return {
		title: 'Overview',
		range,
		...getOverview(range),
		industries: getIndustries(),
		activities: listActivities().slice(0, 7),
		atRisk: listCustomers()
			.filter((customer) => customer.mrr > 0 && customer.health < 60)
			.sort((a, b) => b.mrr - a.mrr)
			.slice(0, 6)
			.map(({ id, name, plan, mrr, health, renewsAt, ownerId }) => ({ id, name, plan, mrr, health, renewsAt, ownerId }))
	};
};
