const whole = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** €129, and €129.50 when there are cents */
export function money(cents: number) {
	return (cents % 100 === 0 ? whole : exact).format(cents / 100);
}

export function date(iso: string) {
	return day.format(new Date(iso));
}

export function plural(count: number, one: string, many = one + 's') {
	return `${count} ${count === 1 ? one : many}`;
}
