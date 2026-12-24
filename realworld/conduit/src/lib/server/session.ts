import type { Cookies } from '@sveltejs/kit';

export const SESSION_COOKIE = 'conduit_session';

const MONTH = 60 * 60 * 24 * 30;

export function startSession(cookies: Cookies, token: string) {
	cookies.set(SESSION_COOKIE, token, { path: '/', maxAge: MONTH, sameSite: 'lax' });
}

export function endSession(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
