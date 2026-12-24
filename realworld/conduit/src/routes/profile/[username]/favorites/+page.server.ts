import { listArticles, pageNumber } from '#lib/server/articles.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) =>
	listArticles({ favorited: params.username }, pageNumber(url), locals.user);
