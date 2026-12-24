import { error, json } from '@sveltejs/kit';
import { markNotificationsRead } from '#lib/server/store.js';
import type { RequestHandler } from './$types';

/** Marks notifications as read: those in `ids`, or all of them */
export const PATCH: RequestHandler = async ({ request }) => {
	const { ids } = (await request.json()) as { ids?: unknown };
	if (ids !== undefined && !(Array.isArray(ids) && ids.every((id) => typeof id === 'string'))) error(400, 'ids has to be a list of ids');
	markNotificationsRead(ids);
	return json({ ok: true });
};
