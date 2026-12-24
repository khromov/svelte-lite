import type { Site } from '../run.ts';

export default {
	title: 'Template',
	description: 'The smallest app that builds with both runtimes',
	port: 4300,
	pages: [{ label: 'Home', path: '/' }],
	flows: [
		{
			name: 'counts clicks',
			async run(page) {
				await page.goto('/');
				await page.getByRole('button').click();
				await page.getByText('clicks: 1').waitFor();
			}
		}
	]
} satisfies Site;
