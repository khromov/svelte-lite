import { json } from '@sveltejs/kit';
import { listCustomers, listTasks } from '#lib/server/store.js';
import type { SearchResults } from '#lib/types.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	const query = (url.searchParams.get('q') ?? '').trim().toLowerCase();
	const matches = (...texts: string[]) => texts.some((text) => text.toLowerCase().includes(query));

	const results: SearchResults = {
		customers: listCustomers()
			.filter((customer) => query && matches(customer.name, customer.domain))
			.slice(0, 6)
			.map(({ id, name, domain }) => ({ id, name, domain })),
		tasks: listTasks()
			.filter((task) => query && matches(task.title, task.id, task.customerName))
			.slice(0, 4)
			.map(({ id, title, customerName }) => ({ id, title, customerName }))
	};
	return json(results);
};
