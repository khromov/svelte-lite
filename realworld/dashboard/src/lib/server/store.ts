import { TODAY, addDays } from '#lib/dates.js';
import { PLANS } from '#lib/labels.js';
import type { ColumnId, Customer, Note, Plan, Role, Task } from '#lib/types.js';
import { activities, board, customers, invoicesOf, members, notes, notifications, usageOf } from './seed';

// The data of the app, in the memory of the server. What is changed is gone when it restarts

// ids are never given out twice, also not after a deletion
let lastCustomer = 1000 + customers.length;
let lastTask = 100 + board.reduce((sum, column) => sum + column.tasks.length, 0);
let lastMember = members.length;

export const listCustomers = () => customers;
export const getCustomer = (id: string) => customers.find((customer) => customer.id === id);

const mrrOf = ({ status, seats, plan }: Pick<Customer, 'status' | 'seats' | 'plan'>) =>
	status === 'active' || status === 'past_due' ? seats * PLANS[plan].perSeat : 0;

export function getCustomerDetails(customer: Customer) {
	return {
		invoices: invoicesOf(customer),
		usage: usageOf(customer),
		notes: notes.get(customer.id) ?? [],
		activity: activities.filter((activity) => activity.customerId === customer.id)
	};
}

type Editable = Pick<Customer, 'name' | 'domain' | 'industry' | 'plan' | 'status' | 'seats' | 'ownerId' | 'renewsAt'>;

export function updateCustomer(customer: Customer, changes: Partial<Editable>) {
	Object.assign(customer, changes);
	customer.mrr = mrrOf(customer);
	return customer;
}

export function createCustomer(input: { name: string; domain: string; plan: Plan; seats: number; ownerId: string; contactName: string; contactEmail: string }) {
	const customer: Customer = {
		id: `cus-${++lastCustomer}`,
		name: input.name,
		domain: input.domain,
		industry: 'Professional services',
		country: 'United States',
		plan: input.plan,
		status: 'trial',
		mrr: 0,
		seats: input.seats,
		seatsUsed: 1,
		health: 60,
		ownerId: input.ownerId,
		createdAt: TODAY,
		renewsAt: addDays(TODAY, 14),
		contacts: [{ name: input.contactName, email: input.contactEmail, role: 'Operations manager', phone: '', primary: true }]
	};
	customers.unshift(customer);
	notes.set(customer.id, []);
	return customer;
}

export function deleteCustomers(ids: string[]) {
	for (const id of ids) {
		const index = customers.findIndex((customer) => customer.id === id);
		if (index !== -1) customers.splice(index, 1);
	}
}

export function addNote(customer: Customer, authorId: string, body: string) {
	const list = notes.get(customer.id) ?? [];
	const note: Note = { id: `note-${customer.id}-${list.length + 1}`, authorId, body, date: TODAY };
	notes.set(customer.id, [note, ...list]);
	return note;
}

export const getBoard = () => board;

export const listTasks = () => board.flatMap((column) => column.tasks);

/** Puts the tasks with these ids into a column, in this order */
export function arrangeColumn(columnId: ColumnId, ids: string[]) {
	const all = new Map(listTasks().map((task) => [task.id, task]));
	const moved = ids.flatMap((id) => all.get(id) ?? []);
	for (const column of board) {
		column.tasks = column.id === columnId ? moved : column.tasks.filter((task) => !ids.includes(task.id));
	}
}

export function createTask(columnId: ColumnId, input: Pick<Task, 'title' | 'description' | 'priority' | 'label' | 'assigneeId' | 'due' | 'customerId'>) {
	const task: Task = {
		...input,
		id: `ONB-${++lastTask}`,
		customerName: getCustomer(input.customerId)?.name ?? '',
		checklist: [],
		comments: 0
	};
	board.find((column) => column.id === columnId)?.tasks.unshift(task);
	return task;
}

export function toggleChecklistItem(taskId: string, index: number) {
	const item = listTasks().find((task) => task.id === taskId)?.checklist[index];
	if (item) item.done = !item.done;
}

export const listActivities = () => activities;
export const listNotifications = () => notifications;

export function markNotificationsRead(ids?: string[]) {
	for (const notification of notifications) {
		if (!ids || ids.includes(notification.id)) notification.read = true;
	}
}

export const listMembers = () => members;
export const getMember = (id: string) => members.find((member) => member.id === id);

export function inviteMember(email: string, role: Role) {
	const name = email
		.split('@')[0]
		.split(/[._-]/)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(' ');
	members.push({ id: `m-${++lastMember}`, name, email, title: 'Invited', role, hue: (members.length * 67) % 360, lastActive: null });
}

export function removeMember(id: string) {
	const index = members.findIndex((member) => member.id === id);
	if (index !== -1) members.splice(index, 1);
}

export const settings = {
	workspace: {
		name: 'Cadence',
		slug: 'cadence',
		supportEmail: 'support@cadence.example',
		currency: 'USD',
		weekStart: 'monday' as 'monday' | 'sunday',
		fiscalYearStart: '2027-01-01',
		shareUsage: true
	},
	notifications: {
		paymentFailed: true,
		trialEnding: true,
		healthDrop: true,
		boardAssigned: false,
		weeklyReport: true,
		digest: 'daily' as 'instant' | 'daily' | 'weekly'
	},
	profile: {
		phone: '+1 555 0134',
		timezone: 'Europe/Stockholm',
		bio: 'Looks after onboarding and renewals. Usually in the Stockholm office.'
	}
};
