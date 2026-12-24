export const site = {
	name: 'Wayside',
	url: 'https://wayside.example',
	tagline: 'Webhook delivery you can see',
	description:
		'Wayside receives, signs, routes and retries your webhooks, and keeps a record of every attempt so that nothing goes missing quietly.',
	email: 'hello@wayside.example'
};

export const absolute = (path: string) => new URL(path, site.url).href;

const dates = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

/** `2026-11-02` as `2 November 2026` */
export const format_date = (iso: string) => dates.format(new Date(iso));
