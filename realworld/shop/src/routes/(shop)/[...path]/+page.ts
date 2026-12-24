import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// any other address, so that its error page has the header and footer of the shop
export const load: PageLoad = () => {
	error(404, 'This page does not exist');
};
