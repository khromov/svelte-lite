import type { ColumnId, CustomerStatus, InvoiceStatus, Plan, Priority, Role } from './types';

export const PLANS: Record<Plan, { label: string; perSeat: number }> = {
	starter: { label: 'Starter', perSeat: 9 },
	growth: { label: 'Growth', perSeat: 16 },
	scale: { label: 'Scale', perSeat: 24 },
	enterprise: { label: 'Enterprise', perSeat: 38 }
};

export const STATUSES: Record<CustomerStatus, string> = {
	active: 'Active',
	trial: 'Trial',
	past_due: 'Past due',
	churned: 'Churned'
};

export const INVOICE_STATUSES: Record<InvoiceStatus, string> = { paid: 'Paid', open: 'Open', overdue: 'Overdue' };

export const ROLES: Record<Role, { label: string; description: string }> = {
	owner: { label: 'Owner', description: 'Full access, billing and deletion' },
	admin: { label: 'Admin', description: 'Manages customers, members and settings' },
	member: { label: 'Member', description: 'Edits customers and the board' },
	viewer: { label: 'Viewer', description: 'Sees everything, changes nothing' }
};

export const PRIORITIES: Record<Priority, string> = { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low' };

export const COLUMNS: Record<ColumnId, string> = {
	backlog: 'Backlog',
	in_progress: 'In progress',
	review: 'Customer review',
	done: 'Live'
};

export const INDUSTRIES = ['Healthcare', 'Hospitality', 'Retail', 'Logistics', 'Education', 'Fitness', 'Professional services', 'Food & drink'];

export const TASK_LABELS = ['Data', 'Integration', 'Planning', 'Security', 'Setup', 'Training'];

export const keysOf = <T extends object>(record: T) => Object.keys(record) as Array<keyof T & string>;
