import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
	return `${salt}:${scryptSync(password, salt, 32).toString('hex')}`;
}

export function verifyPassword(password: string, stored: string) {
	const [salt] = stored.split(':');
	return timingSafeEqual(Buffer.from(hashPassword(password, salt)), Buffer.from(stored));
}
