import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { getSessionMember } from '#lib/server/auth.js';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.member = getSessionMember(event.cookies);

	const signingIn = event.url.pathname === '/login';

	if (!event.locals.member && !signingIn && event.route.id) {
		const target = event.request.method === 'GET' ? event.url.pathname + event.url.search : '/';
		redirect(303, target === '/' ? '/login' : `/login?redirectTo=${encodeURIComponent(target)}`);
	}

	if (event.locals.member && signingIn) redirect(303, '/overview');

	return resolve(event);
};
