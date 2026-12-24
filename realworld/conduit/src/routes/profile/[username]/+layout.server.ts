import { getProfile } from '#lib/server/users.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, params }) => ({
	profile: getProfile(params.username, locals.user)
});
