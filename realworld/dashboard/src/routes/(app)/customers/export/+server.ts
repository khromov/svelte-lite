import { PLANS, STATUSES } from '#lib/labels.js';
import { getMember, listCustomers } from '#lib/server/store.js';
import type { RequestHandler } from './$types';

const cell = (value: string | number) => (/[",\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value));

export const GET: RequestHandler = ({ url }) => {
	const ids = url.searchParams.getAll('id');
	const rows = listCustomers()
		.filter((customer) => ids.length === 0 || ids.includes(customer.id))
		.map((c) => [c.id, c.name, c.domain, STATUSES[c.status], PLANS[c.plan].label, c.mrr, c.seats, c.health, getMember(c.ownerId)?.name ?? '', c.renewsAt]);

	const csv = [['ID', 'Name', 'Domain', 'Status', 'Plan', 'MRR', 'Seats', 'Health', 'Owner', 'Renews'], ...rows]
		.map((row) => row.map(cell).join(','))
		.join('\n');

	return new Response(csv, {
		headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="customers.csv"' }
	});
};
