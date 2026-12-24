import type { Handle } from '@sveltejs/kit/hooks';
import { SESSION_COOKIE } from '#lib/server/session.ts';
import { getUser } from '#lib/server/users.ts';

export const handle: Handle = ({ event, resolve }) => {
	event.locals.user = getUser(event.cookies.get(SESSION_COOKIE));
	return resolve(event);
};
