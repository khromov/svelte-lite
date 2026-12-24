import { FIRST_DAY, TODAY, addDays, daysBetween } from '#lib/dates.js';
import { COLUMNS, INDUSTRIES, PLANS, keysOf } from '#lib/labels.js';
import type {
	Activity,
	BoardColumn,
	ColumnId,
	Contact,
	Customer,
	CustomerStatus,
	Invoice,
	Member,
	MovementPoint,
	Note,
	Notification,
	Plan,
	Priority,
	RevenuePoint,
	Task
} from '#lib/types.js';
import { createRandom } from './random';

const random = createRandom(20261130);

export const members: Member[] = [
	{ id: 'robin', name: 'Robin Ekström', email: 'robin@cadence.example', title: 'Head of Customer Success', role: 'owner', hue: 255, lastActive: '2026-11-30' },
	{ id: 'amara', name: 'Amara Okafor', email: 'amara@cadence.example', title: 'Account manager', role: 'admin', hue: 25, lastActive: '2026-11-30' },
	{ id: 'jonas', name: 'Jonas Weber', email: 'jonas@cadence.example', title: 'Onboarding specialist', role: 'member', hue: 155, lastActive: '2026-11-29' },
	{ id: 'priya', name: 'Priya Raman', email: 'priya@cadence.example', title: 'Account manager', role: 'member', hue: 320, lastActive: '2026-11-30' },
	{ id: 'luca', name: 'Luca Moretti', email: 'luca@cadence.example', title: 'Solutions engineer', role: 'member', hue: 75, lastActive: '2026-11-27' },
	{ id: 'hana', name: 'Hana Sato', email: 'hana@cadence.example', title: 'Billing', role: 'viewer', hue: 200, lastActive: '2026-11-24' }
];

const NAMES = [
	'Alder & Finch', 'Bluepeak Logistics', 'Brightwater Clinics', 'Calder Foods', 'Copperline Studio', 'Dunmore Hotels',
	'Eastgate Pharmacy', 'Ellery Labs', 'Fernhill Schools', 'Foxglove Retail', 'Granite Fitness', 'Greenlane Transit',
	'Harrow Dental', 'Highmoor Energy', 'Ironwood Builders', 'Juniper Cafés', 'Kestrel Air', 'Kingsway Security',
	'Larkspur Events', 'Lindqvist Bakeries', 'Lowland Couriers', 'Maple Street Vets', 'Marlowe Books', 'Meridian Care',
	'Millbrook Farms', 'Northlight Theatres', 'Oakhaven Nursing', 'Orchard Row', 'Osprey Marine', 'Palisade Insurance',
	'Pinecrest Resorts', 'Quarry Lane Gyms', 'Redfern Clinics', 'Ridgeway Rentals', 'Rowan & Pike', 'Saltmarsh Brewing',
	'Sablewood Homes', 'Silverbirch Care', 'Solstice Yoga', 'Stonebridge Law', 'Sundial Childcare', 'Tamarind Kitchens',
	'Thornbury Motors', 'Tidewater Diving', 'Truss Engineering', 'Umber Coffee', 'Vantage Couriers', 'Verdant Gardens',
	'Wexford Markets', 'Willow Creek Spa', 'Windrose Travel', 'Wrenfield Labs', 'Yarrow Health', 'Zephyr Cycles'
];
const SUFFIXES = ['', ' Group', ' North', ' West'];
const COUNTRIES = ['United States', 'United Kingdom', 'Germany', 'Sweden', 'Canada', 'Netherlands', 'Australia', 'Ireland'];
const FIRST_NAMES = ['Alex', 'Beatriz', 'Chidi', 'Dana', 'Elif', 'Farid', 'Greta', 'Hugo', 'Ines', 'Jamal', 'Kaia', 'Leon', 'Mira', 'Noor', 'Otis', 'Paula', 'Quinn', 'Rosa', 'Sami', 'Tove'];
const LAST_NAMES = ['Abbott', 'Berg', 'Castillo', 'Doyle', 'Eriksen', 'Farrow', 'Gupta', 'Hale', 'Ivanov', 'Jansen', 'Kowalski', 'Lopez', 'Meyer', 'Novak', 'Osei', 'Pratt', 'Reyes', 'Shah', 'Thorne', 'Ueda'];
const CONTACT_ROLES = ['Operations manager', 'HR lead', 'Finance', 'IT administrator', 'General manager'];

const slug = (name: string) =>
	name
		.toLowerCase()
		.normalize('NFD')
		.replace(/[^a-z0-9]+/g, '');

function createContacts(domain: string): Contact[] {
	return Array.from({ length: random.int(1, 3) }, (_, i) => {
		const first = random.pick(FIRST_NAMES);
		const last = random.pick(LAST_NAMES);
		return {
			name: `${first} ${last}`,
			email: `${first.toLowerCase()}.${last.toLowerCase()}@${domain}`,
			role: CONTACT_ROLES[(i + random.int(0, 1)) % CONTACT_ROLES.length],
			phone: `+1 555 01${String(random.int(0, 99)).padStart(2, '0')}`,
			primary: i === 0
		};
	});
}

const SEATS: Record<Plan, [number, number]> = { starter: [4, 24], growth: [18, 90], scale: [70, 260], enterprise: [220, 900] };

export const customers: Customer[] = SUFFIXES.flatMap((suffix) => NAMES.map((name) => name + suffix))
	.slice(0, 168)
	.map((name, i) => {
		const plan = random.weighted<Plan>({ starter: 38, growth: 34, scale: 19, enterprise: 9 });
		const status = random.weighted<CustomerStatus>({ active: 78, trial: 10, past_due: 6, churned: 6 });
		const [min, max] = SEATS[plan];
		const seats = random.int(min, max);
		const domain = `${slug(name)}.example`;
		const createdAt = addDays(TODAY, status === 'trial' ? -random.int(1, 20) : -random.int(40, 1100));
		const health = status === 'churned' ? random.int(5, 30) : status === 'past_due' ? random.int(24, 58) : random.int(48, 99);
		return {
			id: `cus-${1001 + i}`,
			name,
			domain,
			industry: random.pick(INDUSTRIES),
			country: random.pick(COUNTRIES),
			plan,
			status,
			mrr: status === 'active' || status === 'past_due' ? seats * PLANS[plan].perSeat : 0,
			seats,
			seatsUsed: Math.max(1, Math.round((seats * (health + random.int(-8, 4))) / 100)),
			health,
			ownerId: random.pick(members.slice(0, 5)).id,
			createdAt,
			renewsAt: addDays(TODAY, status === 'trial' ? random.int(1, 13) : random.int(4, 340)),
			contacts: createContacts(domain)
		};
	});

const findCustomer = (id: string) => customers.find((customer) => customer.id === id)!;

/** Revenue per plan and movements of customers, for each day since `FIRST_DAY` */
export const { revenue, movements, trials } = (() => {
	const days = daysBetween(FIRST_DAY, TODAY) + 1;
	const totals: Record<Plan, number> = { starter: 0, growth: 0, scale: 0, enterprise: 0 };
	for (const customer of customers) totals[customer.plan] += customer.mrr;

	const start: Record<Plan, number> = { starter: 0.72, growth: 0.56, scale: 0.48, enterprise: 0.42 };
	const wobble: Record<Plan, number> = { starter: 0, growth: 0, scale: 0, enterprise: 0 };
	const revenue: RevenuePoint[] = [];
	const movements: MovementPoint[] = [];
	const trials: Array<{ date: string; started: number; converted: number }> = [];

	for (let i = 0; i < days; i++) {
		const date = addDays(FIRST_DAY, i);
		const progress = i / (days - 1);
		const point = { date } as RevenuePoint;
		for (const plan of keysOf(PLANS)) {
			// ends on what the customers of today add up to
			wobble[plan] = (wobble[plan] * 0.94 + (random.next() - 0.5) * 0.012) * (i === days - 1 ? 0 : 1);
			const share = start[plan] + (1 - start[plan]) * progress ** 1.15 + wobble[plan];
			point[plan] = Math.round(totals[plan] * share);
		}
		revenue.push(point);

		const weekend = [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
		const started = weekend ? random.int(0, 2) : random.int(2, 6 + Math.round(progress * 3));
		movements.push({
			date,
			joined: weekend ? random.int(0, 1) : random.int(0, 2 + Math.round(progress)),
			churned: random.chance(weekend ? 0.06 : 0.28) ? 1 : 0
		});
		trials.push({ date, started, converted: Math.round(started * (0.18 + progress * 0.08 + random.next() * 0.16)) });
	}

	return { revenue, movements, trials };
})();

const ACTIVITY_TEXT: Record<Activity['kind'], (customer: Customer) => string> = {
	signup: (c) => `started a trial of ${PLANS[c.plan].label}`,
	upgrade: (c) => `upgraded to ${PLANS[c.plan].label}`,
	downgrade: (c) => `moved down to ${PLANS[c.plan].label}`,
	payment: (c) => `paid an invoice of $${(c.mrr || c.seats * PLANS[c.plan].perSeat).toLocaleString('en-US')}`,
	payment_failed: () => 'had a payment declined',
	note: () => 'got a note from the account manager',
	churn: () => 'cancelled their subscription',
	seats: (c) => `added ${Math.max(2, Math.round(c.seats / 12))} seats`
};

export const activities: Activity[] = Array.from({ length: 60 }, (_, i) => {
	const kind = random.weighted<Activity['kind']>({ signup: 18, upgrade: 14, downgrade: 4, payment: 34, payment_failed: 7, note: 10, churn: 4, seats: 12 });
	const status: CustomerStatus = kind === 'signup' ? 'trial' : kind === 'churn' ? 'churned' : kind === 'payment_failed' ? 'past_due' : 'active';
	const customer = random.pick(customers.filter((c) => c.status === status));
	return {
		id: `act-${i + 1}`,
		kind,
		customerId: customer.id,
		customerName: customer.name,
		text: ACTIVITY_TEXT[kind](customer),
		date: addDays(TODAY, -Math.floor(i / 5))
	};
});

export function invoicesOf(customer: Customer): Invoice[] {
	const own = createRandom(Number(customer.id.slice(4)));
	const months = Math.min(12, Math.floor(daysBetween(customer.createdAt, TODAY) / 30));
	const amount = customer.mrr || customer.seats * PLANS[customer.plan].perSeat;
	return Array.from({ length: customer.status === 'trial' ? 0 : months }, (_, i) => {
		const date = addDays(TODAY, -29 - i * 30);
		return {
			id: `INV-${20480 - i * 168 + Number(customer.id.slice(4)) - 1001}`,
			date,
			dueDate: addDays(date, 30),
			amount: Math.round(amount * (1 - i * 0.015 * own.next())),
			status: i > 0 ? 'paid' : customer.status === 'past_due' ? 'overdue' : own.chance(0.3) ? 'open' : 'paid'
		};
	});
}

/** People that were active in a week, for the last half year */
export function usageOf(customer: Customer) {
	const own = createRandom(Number(customer.id.slice(4)) * 7);
	return Array.from({ length: 26 }, (_, i) => {
		const progress = i / 25;
		const share = customer.status === 'churned' ? 1.6 - progress * 0.6 : 0.62 + progress * 0.38;
		return {
			date: addDays(TODAY, (i - 25) * 7),
			active: i === 25 ? customer.seatsUsed : Math.min(customer.seats, Math.round(customer.seatsUsed * (share + (own.next() - 0.5) * 0.09)))
		};
	});
}

const NOTE_BODIES = [
	'Talked through the rollout to the remaining locations. They want shift templates per site before they add more people.',
	'Asked for an invoice per department. Sent the guide on cost centers, and will follow up next week.',
	'Very happy with the new calendar sync. Open to being a reference for the case study.',
	'Their payroll export broke after the update. Fixed the mapping together, and it has been running since.'
];

export const notes = new Map<string, Note[]>(
	customers.map((customer) => [
		customer.id,
		Array.from({ length: random.int(1, 3) }, (_, i) => ({
			id: `note-${customer.id}-${i + 1}`,
			authorId: i === 0 ? customer.ownerId : random.pick(members).id,
			body: NOTE_BODIES[(Number(customer.id.slice(4)) + i) % NOTE_BODIES.length],
			date: addDays(TODAY, -random.int(1 + i * 14, 12 + i * 20))
		}))
	])
);

const TASK_TITLES: Array<[title: string, label: string]> = [
	['Import employees from spreadsheet', 'Data'],
	['Set up single sign-on', 'Security'],
	['Map locations and departments', 'Setup'],
	['Connect payroll export', 'Integration'],
	['Train shift managers', 'Training'],
	['Agree on rollout plan', 'Planning'],
	['Migrate last quarter’s schedules', 'Data'],
	['Configure overtime rules', 'Setup'],
	['Review data processing agreement', 'Security'],
	['Calendar sync for head office', 'Integration'],
	['Pilot with two locations', 'Planning'],
	['Record a walkthrough for new staff', 'Training'],
	['Set up approval chain for time off', 'Setup'],
	['Hand over to account manager', 'Planning'],
	['Check time clock hardware', 'Integration'],
	['Kick-off call', 'Planning'],
	['Import holiday calendars', 'Data'],
	['Invite the first 50 people', 'Training']
];

const CHECKLIST = ['Agree on scope with the customer', 'Prepare the workspace', 'Test with sample data', 'Get sign-off'];
const BOARD_SHAPE: Record<ColumnId, number> = { backlog: 5, in_progress: 5, review: 3, done: 5 };

export const board: BoardColumn[] = (() => {
	const onboarding = customers.filter((c) => c.status === 'trial' || (c.status === 'active' && daysBetween(c.createdAt, TODAY) < 220));
	let n = 0;
	return keysOf(COLUMNS).map((id) => ({
		id,
		title: COLUMNS[id],
		tasks: Array.from({ length: BOARD_SHAPE[id] }, (): Task => {
			const [title, label] = TASK_TITLES[n % TASK_TITLES.length];
			const customer = onboarding[(n * 5) % onboarding.length];
			const done = id === 'done' ? 4 : id === 'review' ? 3 : id === 'in_progress' ? random.int(1, 2) : 0;
			n++;
			return {
				id: `ONB-${100 + n}`,
				title,
				description: `Part of the onboarding of ${customer.name}. ${customer.seats} seats on ${PLANS[customer.plan].label}, in ${customer.country}.`,
				customerId: customer.id,
				customerName: customer.name,
				priority: random.weighted<Priority>({ low: 20, medium: 44, high: 26, urgent: 10 }),
				label,
				assigneeId: random.pick(members.slice(0, 5)).id,
				due: addDays(TODAY, id === 'done' ? -random.int(1, 14) : random.int(-2, 24)),
				checklist: CHECKLIST.map((text, i) => ({ text, done: i < done })),
				comments: random.int(0, 6)
			};
		})
	}));
})();

const overdue = customers.filter((c) => c.status === 'past_due');
const trialsEnding = customers.filter((c) => c.status === 'trial').sort((a, b) => a.renewsAt.localeCompare(b.renewsAt));

export const notifications: Notification[] = [
	{ id: 'n1', kind: 'billing', title: 'Payment declined', body: `${overdue[0].name} has an overdue invoice.`, href: `/customers/${overdue[0].id}?tab=invoices`, date: '2026-11-30', read: false },
	{ id: 'n2', kind: 'customer', title: 'Trial ends soon', body: `The trial of ${trialsEnding[0].name} ends ${trialsEnding[0].renewsAt === '2026-12-01' ? 'tomorrow' : 'this week'}.`, href: `/customers/${trialsEnding[0].id}`, date: '2026-11-30', read: false },
	{ id: 'n3', kind: 'board', title: 'Ready for review', body: `${board[2].tasks[0].title} for ${board[2].tasks[0].customerName}.`, href: '/board', date: '2026-11-29', read: false },
	{ id: 'n4', kind: 'billing', title: 'Payment declined', body: `${overdue[1].name} has an overdue invoice.`, href: `/customers/${overdue[1].id}?tab=invoices`, date: '2026-11-27', read: true },
	{ id: 'n5', kind: 'customer', title: 'Health score dropped', body: `${findCustomer(overdue[2].id).name} is down to ${overdue[2].health}.`, href: `/customers/${overdue[2].id}`, date: '2026-11-25', read: true }
];
