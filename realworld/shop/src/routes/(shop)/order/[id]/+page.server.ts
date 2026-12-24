import { error } from '@sveltejs/kit';
import { countries } from '#lib/server/checkout.ts';
import { findOrder } from '#lib/server/orders.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const order = findOrder(params.id);
	if (!order) error(404, 'We cannot find this order');
	return { order, country: countries.find(({ code }) => code === order.address.country)!.name };
};
