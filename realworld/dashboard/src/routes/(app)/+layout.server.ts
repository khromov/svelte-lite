import { redirect } from '@sveltejs/kit';
import { listMembers, listNotifications, listTasks } from '#lib/server/store.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, cookies, depends }) => {
	// the guard in hooks.server.ts has sent everybody else away already
	if (!locals.member) redirect(303, '/login');

	depends('app:shell');

	return {
		member: locals.member,
		members: listMembers(),
		notifications: listNotifications(),
		openTasks: listTasks().filter((task) => task.checklist.some((item) => !item.done)).length,
		sidebarOpen: cookies.get('sidebar_state') !== 'false'
	};
};
