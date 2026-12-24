import { fail } from '@sveltejs/kit';
import { message, setError, superValidate } from 'sveltekit-superforms/server';
import { zod4 } from 'sveltekit-superforms/adapters';
import { ROLES } from '#lib/labels.js';
import { inviteSchema } from '#lib/schemas.js';
import { getMember, inviteMember, listMembers, removeMember } from '#lib/server/store.js';
import type { Role } from '#lib/types.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ form: await superValidate(zod4(inviteSchema)) });

export const actions: Actions = {
	async invite({ request }) {
		const form = await superValidate(request, zod4(inviteSchema));
		if (!form.valid) return fail(400, { form });
		if (listMembers().some((member) => member.email === form.data.email)) return setError(form, 'email', 'This person is a member already');
		inviteMember(form.data.email, form.data.role);
		return message(form, `${form.data.email} is invited`);
	},

	async role({ request }) {
		const data = await request.formData();
		const member = getMember(String(data.get('id')));
		const role = String(data.get('role'));
		if (!member || member.role === 'owner' || !(role in ROLES)) return fail(400, { message: 'The role cannot be changed' });
		member.role = role as Role;
		return { ok: true };
	},

	async remove({ request, locals }) {
		const id = String((await request.formData()).get('id'));
		if (id === locals.member?.id) return fail(400, { message: 'You cannot remove yourself' });
		removeMember(id);
		return { ok: true };
	}
};
