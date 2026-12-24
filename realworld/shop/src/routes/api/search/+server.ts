import { suggest } from '#lib/server/catalogue.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	const query = (url.searchParams.get('q') ?? '').slice(0, 100);
	return Response.json(suggest(query), { headers: { 'cache-control': 'public, max-age=60' } });
};
