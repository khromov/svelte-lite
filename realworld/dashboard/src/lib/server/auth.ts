import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { getMember, listMembers } from './store';

export const SESSION_COOKIE = 'session';
const WEEK = 60 * 60 * 24 * 7;

/** Session token to member id */
const sessions = new Map<string, string>();

const hash = (text: string) => createHash('sha256').update(text).digest();
/** The demo has one password for everybody */
const PASSWORD = hash('demo-cadence');

export function verifyCredentials(email: string, password: string) {
	const member = listMembers().find((candidate) => candidate.email === email.trim().toLowerCase());
	return timingSafeEqual(hash(password), PASSWORD) && member ? member : null;
}

export function startSession(cookies: Cookies, memberId: string, remember: boolean) {
	const token = randomUUID();
	sessions.set(token, memberId);
	cookies.set(SESSION_COOKIE, token, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: remember ? WEEK * 4 : undefined });
}

export function endSession(cookies: Cookies) {
	const token = cookies.get(SESSION_COOKIE);
	if (token) sessions.delete(token);
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

export function getSessionMember(cookies: Cookies) {
	const id = sessions.get(cookies.get(SESSION_COOKIE) ?? '');
	return (id && getMember(id)) || null;
}
