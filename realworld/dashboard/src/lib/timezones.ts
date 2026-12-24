const ZONES = [
	'America/Anchorage', 'America/Chicago', 'America/Denver', 'America/Halifax', 'America/Los_Angeles', 'America/Mexico_City',
	'America/New_York', 'America/Phoenix', 'America/Sao_Paulo', 'America/Toronto', 'America/Vancouver', 'Asia/Dubai',
	'Asia/Hong_Kong', 'Asia/Jakarta', 'Asia/Karachi', 'Asia/Kolkata', 'Asia/Seoul', 'Asia/Singapore', 'Asia/Tokyo',
	'Australia/Brisbane', 'Australia/Melbourne', 'Australia/Perth', 'Australia/Sydney', 'Europe/Amsterdam', 'Europe/Athens',
	'Europe/Berlin', 'Europe/Dublin', 'Europe/Helsinki', 'Europe/Istanbul', 'Europe/Lisbon', 'Europe/London', 'Europe/Madrid',
	'Europe/Oslo', 'Europe/Paris', 'Europe/Prague', 'Europe/Rome', 'Europe/Stockholm', 'Europe/Vienna', 'Europe/Warsaw',
	'Europe/Zurich', 'Pacific/Auckland', 'Pacific/Honolulu', 'UTC'
];

export const TIME_ZONES = ZONES.map((value) => ({ value, label: value.replace(/^\w+\//, '').replaceAll('_', ' ') }));
