<script lang="ts">
	import { untrack } from 'svelte';
	import { superForm } from 'sveltekit-superforms/client';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import type { Infer, SuperValidated } from 'sveltekit-superforms';
	import { toast } from 'svelte-sonner';
	import DateField from '#lib/components/app/date-field.svelte';
	import FormField from '#lib/components/app/form-field.svelte';
	import SelectField from '#lib/components/app/select-field.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { TODAY } from '#lib/dates.js';
	import { formatCurrency } from '#lib/format.js';
	import { INDUSTRIES, PLANS, STATUSES, keysOf } from '#lib/labels.js';
	import { customerSchema } from '#lib/schemas.js';
	import type { Member } from '#lib/types.js';

	let {
		open = $bindable(),
		data,
		members
	}: { open: boolean; data: SuperValidated<Infer<typeof customerSchema>, string>; members: Member[] } = $props();

	// svelte-ignore state_referenced_locally
	const { form, errors, enhance, submitting, tainted, isTainted, reset } = superForm(data, {
		validators: zod4Client(customerSchema),
		resetForm: false,
		onUpdated({ form }) {
			if (!form.valid) return;
			open = false;
			toast.success(form.message ?? 'Saved');
		},
		onError: () => void toast.error('The changes could not be saved')
	});

	// starts from what is saved, and not from what was typed the last time
	$effect.pre(() => {
		if (open) untrack(() => reset({ data: data.data, newState: data.data }));
	});

	const plans = keysOf(PLANS).map((value) => ({ value, label: PLANS[value].label }));
	const statuses = keysOf(STATUSES).map((value) => ({ value, label: STATUSES[value] }));
	const industries = INDUSTRIES.map((value) => ({ value, label: value }));
	const owners = $derived(members.map(({ id, name }) => ({ value: id, label: name })));
	const price = $derived(PLANS[$form.plan].perSeat * ($form.seats || 0));
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title>Edit customer</Dialog.Title>
			<Dialog.Description>A change of plan or seats is on the next invoice.</Dialog.Description>
		</Dialog.Header>
		<form method="POST" action="?/update" class="grid gap-5" use:enhance>
			<div class="grid gap-5 sm:grid-cols-2">
				<FormField name="name" label="Company" errors={$errors.name}>
					{#snippet children(control)}<Input {...control} bind:value={$form.name} />{/snippet}
				</FormField>
				<FormField name="domain" label="Domain" errors={$errors.domain}>
					{#snippet children(control)}<Input {...control} bind:value={$form.domain} />{/snippet}
				</FormField>
				<FormField name="industry" label="Industry" errors={$errors.industry}>
					{#snippet children(control)}<SelectField {control} options={industries} bind:value={$form.industry} />{/snippet}
				</FormField>
				<FormField name="status" label="Status" errors={$errors.status}>
					{#snippet children(control)}<SelectField {control} options={statuses} bind:value={$form.status} />{/snippet}
				</FormField>
				<FormField name="plan" label="Plan" errors={$errors.plan}>
					{#snippet children(control)}<SelectField {control} options={plans} bind:value={$form.plan} />{/snippet}
				</FormField>
				<FormField name="seats" label="Seats" errors={$errors.seats} description="{formatCurrency(price)} per month">
					{#snippet children(control)}<Input {...control} type="number" min="1" bind:value={$form.seats} />{/snippet}
				</FormField>
				<FormField name="ownerId" label="Owner" errors={$errors.ownerId}>
					{#snippet children(control)}<SelectField {control} options={owners} bind:value={$form.ownerId} />{/snippet}
				</FormField>
				<FormField name="renewsAt" label="Renews" errors={$errors.renewsAt}>
					{#snippet children(control)}<DateField {control} min={TODAY} bind:value={$form.renewsAt} />{/snippet}
				</FormField>
			</div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (open = false)}>Cancel</Button>
				<Button type="submit" disabled={$submitting || !isTainted($tainted)}>Save changes</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
