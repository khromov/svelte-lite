<script lang="ts">
	import { untrack } from 'svelte';
	import { superForm } from 'sveltekit-superforms/client';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import type { Infer, SuperValidated } from 'sveltekit-superforms';
	import { toast } from 'svelte-sonner';
	import ComboboxField from '#lib/components/app/combobox-field.svelte';
	import DateField from '#lib/components/app/date-field.svelte';
	import FormField from '#lib/components/app/form-field.svelte';
	import SelectField from '#lib/components/app/select-field.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { TODAY } from '#lib/dates.js';
	import { COLUMNS, PRIORITIES, TASK_LABELS, keysOf } from '#lib/labels.js';
	import { taskSchema } from '#lib/schemas.js';
	import type { ColumnId, Member } from '#lib/types.js';

	let {
		column = $bindable(),
		data,
		members,
		customers
	}: {
		/** The column that the task goes into. The dialog is closed without one */
		column: ColumnId | null;
		data: SuperValidated<Infer<typeof taskSchema>, string>;
		members: Member[];
		customers: Array<{ id: string; name: string }>;
	} = $props();

	// svelte-ignore state_referenced_locally
	const { form, errors, enhance, submitting, reset } = superForm(data, {
		validators: zod4Client(taskSchema),
		onUpdated({ form }) {
			if (!form.valid) return;
			column = null;
			toast.success(form.message ?? 'Created');
		}
	});

	$effect.pre(() => {
		if (column) untrack(() => reset({ data: { ...data.data, column: column! } }));
	});

	const columns = keysOf(COLUMNS).map((value) => ({ value, label: COLUMNS[value] }));
	const priorities = keysOf(PRIORITIES).map((value) => ({ value, label: PRIORITIES[value] }));
	const labels = TASK_LABELS.map((value) => ({ value, label: value }));
	const people = $derived(members.map(({ id, name }) => ({ value: id, label: name })));
	const companies = $derived(customers.map(({ id, name }) => ({ value: id, label: name })));
</script>

<Dialog.Root bind:open={() => column !== null, (open) => !open && (column = null)}>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>New task</Dialog.Title>
			<Dialog.Description>For the onboarding of a customer.</Dialog.Description>
		</Dialog.Header>
		<form method="POST" action="/board?/create" class="grid gap-5" use:enhance>
			<FormField name="title" label="Title" errors={$errors.title}>
				{#snippet children(control)}<Input {...control} bind:value={$form.title} />{/snippet}
			</FormField>
			<FormField name="customerId" label="Customer" errors={$errors.customerId}>
				{#snippet children(control)}<ComboboxField {control} options={companies} placeholder="Pick a customer" bind:value={$form.customerId} />{/snippet}
			</FormField>
			<FormField name="description" label="Description" errors={$errors.description}>
				{#snippet children(control)}<Textarea {...control} rows={3} bind:value={$form.description} />{/snippet}
			</FormField>
			<div class="grid gap-5 sm:grid-cols-2">
				<FormField name="column" label="Column" errors={$errors.column}>
					{#snippet children(control)}<SelectField {control} options={columns} bind:value={$form.column} />{/snippet}
				</FormField>
				<FormField name="priority" label="Priority" errors={$errors.priority}>
					{#snippet children(control)}<SelectField {control} options={priorities} bind:value={$form.priority} />{/snippet}
				</FormField>
				<FormField name="assigneeId" label="Assignee" errors={$errors.assigneeId}>
					{#snippet children(control)}<SelectField {control} options={people} bind:value={$form.assigneeId} />{/snippet}
				</FormField>
				<FormField name="label" label="Label" errors={$errors.label}>
					{#snippet children(control)}<SelectField {control} options={labels} bind:value={$form.label} />{/snippet}
				</FormField>
				<FormField name="due" label="Due" errors={$errors.due}>
					{#snippet children(control)}<DateField {control} min={TODAY} bind:value={$form.due} />{/snippet}
				</FormField>
			</div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (column = null)}>Cancel</Button>
				<Button type="submit" disabled={$submitting}>Create task</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
