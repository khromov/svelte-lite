import { randomUUID } from 'node:crypto';
import { error } from '@sveltejs/kit';
import type { Errors, Profile, User } from '#lib/types.ts';
import { db, findUser, nextId, type UserRecord } from './db.ts';
import { hashPassword, verifyPassword } from './password.ts';
import { Validation } from './validate.ts';

type Session = { user: User; token: string };

function toUser({ username, email, bio, image }: UserRecord): User {
	return { username, email, bio, image };
}

export function toProfile(record: UserRecord, viewer: User | null): Profile {
	const { username, bio, image } = record;
	const following = viewer ? !!findUser(viewer.username)?.following.has(record.id) : false;
	return { username, bio, image, following };
}

function createSession(record: UserRecord): Session {
	const token = randomUUID();
	db.sessions.set(token, record.id);
	return { user: toUser(record), token };
}

/** Whether a name or an address belongs to somebody else */
function checkTaken(validation: Validation, username: string, email: string, self?: UserRecord) {
	for (const user of db.users.values()) {
		if (user === self) continue;
		if (user.username.toLowerCase() === username.toLowerCase()) {
			validation.add('username', 'has already been taken');
		}
		if (user.email.toLowerCase() === email.toLowerCase()) {
			validation.add('email', 'has already been taken');
		}
	}
}

/** The record of the signed-in user. A visitor without one is an error */
export function requireUser(viewer: User | null) {
	const record = viewer && findUser(viewer.username);
	if (!record) error(401, 'You have to sign in to do that');
	return record;
}

export function getUser(token: string | undefined): User | null {
	const record = token ? db.users.get(db.sessions.get(token) ?? 0) : undefined;
	return record ? toUser(record) : null;
}

export function login(input: { email: string; password: string }): Session | { errors: Errors } {
	const validation = new Validation();
	validation.required(input);
	validation.email(input.email);
	if (validation.failed) return { errors: validation.errors };

	const record = [...db.users.values()].find(
		(user) => user.email.toLowerCase() === input.email.toLowerCase()
	);
	if (!record || !verifyPassword(input.password, record.password)) {
		return { errors: { 'email or password': ['is invalid'] } };
	}

	return createSession(record);
}

export function register(input: {
	username: string;
	email: string;
	password: string;
}): Session | { errors: Errors } {
	const validation = new Validation();
	validation.required(input);
	validation.email(input.email);
	checkTaken(validation, input.username, input.email);
	if (validation.failed) return { errors: validation.errors };

	const record: UserRecord = {
		id: nextId(db.users.values()),
		username: input.username.trim(),
		email: input.email.trim(),
		password: hashPassword(input.password),
		bio: null,
		image: null,
		following: new Set()
	};
	db.users.set(record.id, record);

	return createSession(record);
}

export function logout(token: string | undefined) {
	if (token) db.sessions.delete(token);
}

/** An empty password leaves the old one as it is, an empty bio or image removes it */
export function updateUser(
	viewer: User | null,
	input: { username: string; email: string; password: string; bio: string; image: string }
): { user: User } | { errors: Errors } {
	const record = requireUser(viewer);

	const validation = new Validation();
	validation.required({ username: input.username, email: input.email });
	validation.email(input.email);
	checkTaken(validation, input.username, input.email, record);
	if (validation.failed) return { errors: validation.errors };

	record.username = input.username.trim();
	record.email = input.email.trim();
	record.bio = input.bio.trim() || null;
	record.image = input.image.trim() || null;
	if (input.password) record.password = hashPassword(input.password);

	return { user: toUser(record) };
}

function profileRecord(username: string) {
	return findUser(username) ?? error(404, `There is nobody here called ${username}`);
}

export function getProfile(username: string, viewer: User | null) {
	return toProfile(profileRecord(username), viewer);
}

export function setFollowing(username: string, viewer: User | null, following: boolean) {
	const user = requireUser(viewer);
	const record = profileRecord(username);
	if (following) user.following.add(record.id);
	else user.following.delete(record.id);
	return toProfile(record, viewer);
}
