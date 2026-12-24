/** The order of the sidebar. The slug of the first page is empty: it is /docs itself */
export const docs = [
	{
		title: 'Start here',
		pages: [
			{ slug: '', title: 'What Wayside does' },
			{ slug: 'quickstart', title: 'Quickstart' }
		]
	},
	{
		title: 'Guides',
		pages: [
			{ slug: 'sending-events', title: 'Sending events' },
			{ slug: 'verifying-signatures', title: 'Verifying signatures' },
			{ slug: 'retries-and-replay', title: 'Retries and replay' },
			{ slug: 'routing-rules', title: 'Routing rules' }
		]
	},
	{
		title: 'Reference',
		pages: [
			{ slug: 'cli', title: 'Command line' },
			{ slug: 'errors', title: 'Errors and limits' }
		]
	}
];

export const doc_pages = docs.flatMap((group) =>
	group.pages.map((page) => ({ ...page, group: group.title }))
);
