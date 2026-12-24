<script lang="ts">
	import { superForm } from 'sveltekit-superforms/client';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import type { Infer, SuperValidated } from 'sveltekit-superforms';
	import { toast } from 'svelte-sonner';
	import FormField from '#lib/components/app/form-field.svelte';
	import SelectField from '#lib/components/app/select-field.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { ROLES } from '#lib/labels.js';
	import { inviteSchema } from '#lib/schemas.js';

	let { open = $bindable(), data }: { open: boolean; data: SuperValidated<Infer<typeof inviteSchema>, string> } = $props();

	// svelte-ignore state_referenced_locally
	const { form, errors, enhance, submitting, reset } = superForm(data, {
		validators: zod4Client(inviteSchema),
		onUpdated({ form }) {
			if (!form.valid) return;
			open = false;
			toast.success(form.message ?? 'Invited');
		}
	});

	const roles = (['admin', 'member', 'viewer'] as const).map((value) => ({ value, label: ROLES[value].label }));
</script>

<Dialog.Root bind:open onOpenChangeComplete={(isOpen) => !isOpen && reset()}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Invite somebody</Dialog.Title>
			<Dialog.Description>They get an email with a link that works for a week.</Dialog.Description>
		</Dialog.Header>
		<form method="POST" action="?/invite" class="grid gap-5" use:enhance>
			<FormField name="email" label="Email" errors={$errors.email}>
				{#snippet children(control)}<Input {...control} type="email" bind:value={$form.email} />{/snippet}
			</FormField>
			<FormField name="role" label="Role" errors={$errors.role} description={ROLES[$form.role].description}>
				{#snippet children(control)}<SelectField {control} options={roles} bind:value={$form.role} />{/snippet}
			</FormField>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (open = false)}>Cancel</Button>
				<Button type="submit" disabled={$submitting}>Send invitation</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
