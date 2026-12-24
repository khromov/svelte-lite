export interface SeedUser {
	username: string;
	bio: string | null;
	/** Without one, the site shows the default avatar */
	image: string | null;
	following: string[];
}

/** Their address is `<username>@conduit.example`, and all of them have this password */
export const SEED_PASSWORD = 'conduit';

const image = (username: string) => `/images/avatars/${username}.jpg`;

export const users: SeedUser[] = [
	{
		username: 'maya-lindqvist',
		bio: 'Front-end developer in Gothenburg. I plan ferry timetables for a living, and delete code for fun.',
		image: image('maya-lindqvist'),
		following: ['priya-raman', 'jonas-weber', 'tomas-okafor', 'nora-haddad', 'aiko-tanaka']
	},
	{
		username: 'tomas-okafor',
		bio: 'Databases, mostly the boring parts. Seventeen years of Postgres and still surprised.',
		image: image('tomas-okafor'),
		following: ['maya-lindqvist', 'elena-petrova', 'jonas-weber']
	},
	{
		username: 'priya-raman',
		bio: 'Designer who writes CSS. Accessibility is not a phase of the project.',
		image: image('priya-raman'),
		following: ['maya-lindqvist', 'nora-haddad']
	},
	{
		username: 'jonas-weber',
		bio: 'I make web pages faster, and tell people about the phone in my drawer.',
		image: image('jonas-weber'),
		following: ['maya-lindqvist', 'tomas-okafor']
	},
	{
		username: 'elena-petrova',
		bio: 'Test engineer. Cannot reproduce is not an answer.',
		image: image('elena-petrova'),
		following: ['tomas-okafor', 'sam-whitlock', 'maya-lindqvist', 'nora-haddad']
	},
	{
		username: 'sam-whitlock',
		bio: 'Engineering manager, formerly an engineer, always taking notes.',
		image: image('sam-whitlock'),
		following: ['elena-petrova', 'nora-haddad']
	},
	{
		username: 'aiko-tanaka',
		bio: 'Roaster. Ran a café for three years and has opinions about your laptop.',
		image: image('aiko-tanaka'),
		following: ['lucas-moreau', 'nora-haddad']
	},
	{
		username: 'lucas-moreau',
		bio: 'Walks uphill at weekends and writes about it on Mondays.',
		image: image('lucas-moreau'),
		following: ['aiko-tanaka']
	},
	{
		username: 'nora-haddad',
		bio: 'Editor. I have read your first paragraph, and we can do without it.',
		image: image('nora-haddad'),
		following: ['maya-lindqvist', 'priya-raman', 'sam-whitlock', 'lucas-moreau', 'aiko-tanaka']
	},
	{
		username: 'ben-achterberg',
		bio: null,
		image: null,
		following: ['maya-lindqvist', 'tomas-okafor']
	}
];
