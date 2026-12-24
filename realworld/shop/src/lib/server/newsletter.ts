const subscribers = new Set<string>();

export function subscribe(email: string) {
	const known = subscribers.has(email.toLowerCase());
	subscribers.add(email.toLowerCase());
	return !known;
}
