import type { IsoDate } from './types';

/** The data ends on this day, and everything that is relative to "today" is relative to it */
export const TODAY: IsoDate = '2026-11-30';
export const FIRST_DAY: IsoDate = '2025-06-01';

const DAY = 86_400_000;

export const toDate = (iso: IsoDate) => new Date(`${iso}T00:00:00Z`);
export const toIso = (date: Date): IsoDate => date.toISOString().slice(0, 10);
export const addDays = (iso: IsoDate, days: number) => toIso(new Date(toDate(iso).getTime() + days * DAY));
export const daysBetween = (from: IsoDate, to: IsoDate) =>
	Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY);

export const isIsoDate = (value: unknown): value is IsoDate =>
	typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toDate(value).getTime());

export interface DateRange {
	from: IsoDate;
	to: IsoDate;
}

export const RANGE_PRESETS = [
	{ id: '7d', label: 'Last 7 days', days: 7 },
	{ id: '30d', label: 'Last 30 days', days: 30 },
	{ id: '90d', label: 'Last 90 days', days: 90 },
	{ id: '12m', label: 'Last 12 months', days: 365 }
] as const;

export const presetRange = (days: number): DateRange => ({ from: addDays(TODAY, 1 - days), to: TODAY });
