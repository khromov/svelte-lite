import { z } from 'zod';
import { TODAY, isIsoDate } from './dates';

const domain = z
	.string()
	.trim()
	.toLowerCase()
	.regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, 'Enter a domain such as acme.com');
const plan = z.enum(['starter', 'growth', 'scale', 'enterprise']);
const isoDate = z.string().refine(isIsoDate, 'Pick a date');

export const customerSchema = z.object({
	name: z.string().trim().min(2, 'Enter at least 2 characters').max(60),
	domain,
	industry: z.string().min(1, 'Pick an industry'),
	plan,
	status: z.enum(['active', 'trial', 'past_due', 'churned']),
	seats: z.number().int().min(1, 'At least one seat').max(5000, 'Talk to us about more than 5,000 seats'),
	ownerId: z.string().min(1, 'Pick an owner'),
	renewsAt: isoDate.refine((date) => date >= TODAY, 'The renewal cannot be in the past')
});

export const newCustomerSchema = z.object({
	name: z.string().trim().min(2, 'Enter at least 2 characters').max(60),
	domain,
	contactName: z.string().trim().min(2, 'Enter a name'),
	contactEmail: z.email('Enter a valid email address'),
	plan,
	seats: z.number().int().min(1, 'At least one seat').max(5000).default(10),
	ownerId: z.string().min(1, 'Pick an owner')
});

export const taskSchema = z.object({
	title: z.string().trim().min(3, 'Enter at least 3 characters').max(80),
	description: z.string().trim().max(400),
	customerId: z.string().min(1, 'Pick a customer'),
	column: z.enum(['backlog', 'in_progress', 'review', 'done']),
	priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
	label: z.string().min(1).default('Setup'),
	assigneeId: z.string().min(1, 'Pick somebody'),
	due: isoDate
});

export const profileSchema = z.object({
	name: z.string().trim().min(2, 'Enter your name').max(60),
	title: z.string().trim().max(60),
	phone: z
		.string()
		.trim()
		.regex(/^\+?[\d\s()-]{6,20}$/, 'Enter a phone number')
		.or(z.literal('')),
	timezone: z.string().min(1, 'Pick a time zone'),
	bio: z.string().trim().max(160, 'Keep it under 160 characters')
});

export const workspaceSchema = z.object({
	name: z.string().trim().min(2, 'Enter at least 2 characters').max(40),
	slug: z.string().regex(/^[a-z0-9-]{3,30}$/, 'Use 3 to 30 lowercase letters, digits and dashes'),
	supportEmail: z.email('Enter a valid email address'),
	currency: z.string().length(3),
	weekStart: z.enum(['monday', 'sunday']),
	fiscalYearStart: isoDate,
	shareUsage: z.boolean()
});

export const notificationSchema = z.object({
	paymentFailed: z.boolean(),
	trialEnding: z.boolean(),
	healthDrop: z.boolean(),
	boardAssigned: z.boolean(),
	weeklyReport: z.boolean(),
	digest: z.enum(['instant', 'daily', 'weekly'])
});

export const inviteSchema = z.object({
	email: z.email('Enter a valid email address'),
	role: z.enum(['admin', 'member', 'viewer']).default('member')
});
