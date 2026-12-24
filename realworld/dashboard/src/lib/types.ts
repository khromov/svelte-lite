export type Plan = 'starter' | 'growth' | 'scale' | 'enterprise';
export type CustomerStatus = 'active' | 'trial' | 'past_due' | 'churned';
export type Role = 'owner' | 'admin' | 'member' | 'viewer';

/** `YYYY-MM-DD` */
export type IsoDate = string;

export interface Member {
	id: string;
	name: string;
	email: string;
	title: string;
	role: Role;
	/** Hue of the avatar */
	hue: number;
	lastActive: IsoDate | null;
}

export interface Contact {
	name: string;
	email: string;
	role: string;
	phone: string;
	primary: boolean;
}

export interface Customer {
	id: string;
	name: string;
	domain: string;
	industry: string;
	country: string;
	plan: Plan;
	status: CustomerStatus;
	/** In US dollars per month */
	mrr: number;
	seats: number;
	seatsUsed: number;
	/** 0 to 100 */
	health: number;
	ownerId: string;
	createdAt: IsoDate;
	renewsAt: IsoDate;
	contacts: Contact[];
}

export type InvoiceStatus = 'paid' | 'open' | 'overdue';

export interface Invoice {
	id: string;
	date: IsoDate;
	dueDate: IsoDate;
	amount: number;
	status: InvoiceStatus;
}

export type ActivityKind = 'signup' | 'upgrade' | 'downgrade' | 'payment' | 'payment_failed' | 'note' | 'churn' | 'seats';

export interface Activity {
	id: string;
	kind: ActivityKind;
	customerId: string;
	customerName: string;
	text: string;
	date: IsoDate;
}

export interface Note {
	id: string;
	authorId: string;
	body: string;
	date: IsoDate;
}

export type ColumnId = 'backlog' | 'in_progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
	id: string;
	title: string;
	description: string;
	customerId: string;
	customerName: string;
	priority: Priority;
	label: string;
	assigneeId: string;
	due: IsoDate;
	checklist: Array<{ text: string; done: boolean }>;
	comments: number;
}

export interface BoardColumn {
	id: ColumnId;
	title: string;
	tasks: Task[];
}

export interface Notification {
	id: string;
	title: string;
	body: string;
	href: string;
	kind: 'billing' | 'customer' | 'board';
	date: IsoDate;
	read: boolean;
}

export interface RevenuePoint {
	date: IsoDate;
	starter: number;
	growth: number;
	scale: number;
	enterprise: number;
}

export interface MovementPoint {
	date: IsoDate;
	joined: number;
	churned: number;
}

export interface Kpi {
	key: 'mrr' | 'customers' | 'conversion' | 'churn';
	label: string;
	value: number;
	format: 'currency' | 'number' | 'percent';
	/** Relative to the period before, or in percentage points for `percent` */
	change: number;
	/** Whether a higher value is the better one */
	higherIsBetter: boolean;
	trend: number[];
}

/** What `/api/search` answers */
export interface SearchResults {
	customers: Array<Pick<Customer, 'id' | 'name' | 'domain'>>;
	tasks: Array<Pick<Task, 'id' | 'title' | 'customerName'>>;
}
