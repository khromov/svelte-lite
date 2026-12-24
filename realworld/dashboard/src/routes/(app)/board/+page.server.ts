import { fail } from '@sveltejs/kit';
import { message, superValidate } from 'sveltekit-superforms/server';
import { zod4 } from 'sveltekit-superforms/adapters';
import { TODAY, addDays } from '#lib/dates.js';
import { COLUMNS } from '#lib/labels.js';
import { taskSchema } from '#lib/schemas.js';
import { arrangeColumn, createTask, getBoard, listCustomers, toggleChecklistItem } from '#lib/server/store.js';
import type { ColumnId } from '#lib/types.js';
import type { Actions, PageServerLoad } from './$types';

const isColumn = (value: unknown): value is ColumnId => typeof value === 'string' && value in COLUMNS;

export const load: PageServerLoad = async ({ locals }) => ({
	title: 'Onboarding',
	columns: getBoard(),
	customers: listCustomers().map(({ id, name }) => ({ id, name })),
	form: await superValidate({ column: 'backlog', assigneeId: locals.member?.id, due: addDays(TODAY, 7) }, zod4(taskSchema), { errors: false })
});

export const actions: Actions = {
	/** What is in a column, from top to bottom */
	async arrange({ request }) {
		const data = await request.formData();
		const column = data.get('column');
		if (!isColumn(column)) return fail(400, { message: 'There is no such column' });
		arrangeColumn(column, data.getAll('ids').map(String));
		return { ok: true };
	},

	async check({ request }) {
		const data = await request.formData();
		toggleChecklistItem(String(data.get('task')), Number(data.get('item')));
		return { ok: true };
	},

	async create({ request }) {
		const form = await superValidate(request, zod4(taskSchema));
		if (!form.valid) return fail(400, { form });
		const { column, ...input } = form.data;
		const task = createTask(column, input);
		return message(form, `${task.id} is on the board`);
	}
};
