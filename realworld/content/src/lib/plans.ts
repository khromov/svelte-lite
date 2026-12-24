export type Period = 'monthly' | 'yearly';

export interface Plan {
	id: 'siding' | 'main' | 'trunk';
	name: string;
	summary: string;
	/** Dollars per month, by how it is paid. Nothing if it is by agreement */
	price: Record<Period, number> | null;
	/** Events that are included each month */
	included: number;
	/** Dollars for each million events on top */
	overage: number;
	features: string[];
	cta: { label: string; topic: 'trial' | 'sales' };
}

export const plans: Plan[] = [
	{
		id: 'siding',
		name: 'Siding',
		summary: 'For a side project, or for finding out whether this works for you.',
		price: { monthly: 0, yearly: 0 },
		included: 50_000,
		overage: 0,
		features: ['50,000 events a month', '3 endpoints', '3 days of history', 'Community support'],
		cta: { label: 'Start free', topic: 'trial' }
	},
	{
		id: 'main',
		name: 'Main line',
		summary: 'For a product whose customers depend on its webhooks.',
		price: { monthly: 90, yearly: 75 },
		included: 2_000_000,
		overage: 18,
		features: [
			'2 million events a month',
			'Unlimited endpoints',
			'30 days of history and replay',
			'Customer portal under your domain',
			'Support by email within a day'
		],
		cta: { label: 'Try it for 14 days', topic: 'trial' }
	},
	{
		id: 'trunk',
		name: 'Trunk',
		summary: 'For volume, regions of your own, and people who answer the phone.',
		price: null,
		included: 100_000_000,
		overage: 0,
		features: [
			'Volume pricing from 100 million events',
			'Pinned to the EU, the US or both',
			'13 months of history',
			'SSO, audit log and role-based access',
			'99.99% uptime, in the contract'
		],
		cta: { label: 'Talk to us', topic: 'sales' }
	}
];

type Cell = boolean | string;

export const comparison: Array<{ title: string; rows: Array<{ label: string; note?: string; cells: [Cell, Cell, Cell] }> }> = [
	{
		title: 'Delivery',
		rows: [
			{ label: 'Events included', cells: ['50,000', '2 million', 'From 100 million'] },
			{ label: 'More events', cells: [false, '$18 per million', 'By volume'] },
			{ label: 'Endpoints', cells: ['3', 'Unlimited', 'Unlimited'] },
			{
				label: 'Throughput',
				note: 'Events above it wait in the queue. None are refused.',
				cells: ['10 per second', '500 per second', 'By agreement']
			},
			{ label: 'Retries', cells: ['5 over 1 hour', '12 over 3 days', 'Your own schedule'] },
			{ label: 'Ordered delivery', cells: [false, true, true] }
		]
	},
	{
		title: 'Finding out what happened',
		rows: [
			{ label: 'History', cells: ['3 days', '30 days', '13 months'] },
			{ label: 'Replay', cells: ['One at a time', 'In bulk', 'In bulk, and by API'] },
			{ label: 'Search in payloads', cells: [false, true, true] },
			{ label: 'Export to your warehouse', cells: [false, true, true] }
		]
	},
	{
		title: 'Your customers',
		rows: [
			{ label: 'Customer portal', cells: [false, 'Your domain', 'Your domain and design'] },
			{ label: 'Alerts for failing endpoints', cells: [true, true, true] }
		]
	},
	{
		title: 'Security and support',
		rows: [
			{ label: 'Signed payloads', cells: [true, true, true] },
			{ label: 'Static IP addresses', cells: [false, true, true] },
			{ label: 'SSO and audit log', cells: [false, false, true] },
			{ label: 'Data residency', cells: ['US', 'US or EU', 'US, EU or both'] },
			{ label: 'Support', cells: ['Community', 'Within a day', 'Within an hour, by phone'] }
		]
	}
];
