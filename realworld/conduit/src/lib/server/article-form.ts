import { fields } from './form.ts';

/** What the form of Editor.svelte sends */
export async function readArticle(request: Request) {
	const data = await request.formData();
	return {
		...fields(data, 'title', 'description', 'body'),
		tagList: data.getAll('tag').map(String)
	};
}
