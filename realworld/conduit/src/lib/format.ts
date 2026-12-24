const date = new Intl.DateTimeFormat('en-US', {
	year: 'numeric',
	month: 'long',
	day: 'numeric',
	// the same on the server and in every browser
	timeZone: 'UTC'
});

export function formatDate(iso: string) {
	return date.format(new Date(iso));
}
