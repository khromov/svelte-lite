<script lang="ts">
	import { superForm } from 'sveltekit-superforms/client';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import type { Infer, SuperValidated } from 'sveltekit-superforms';
	import FormField from '#lib/components/app/form-field.svelte';
	import SelectField from '#lib/components/app/select-field.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { PLANS, keysOf } from '#lib/labels.js';
	import { newCustomerSchema } from '#lib/schemas.js';
	import type { Member } from '#lib/types.js';

	let {
		open = $bindable(),
		data,
		members
	}: { open: boolean; data: SuperValidated<Infer<typeof newCustomerSchema>>; members: Member[] } = $props();

	// svelte-ignore state_referenced_locally
	const { form, errors, enhance, submitting, reset } = superForm(data, {
		validators: zod4Client(newCustomerSchema),
		invalidateAll: 'force'
	});

	const plans = keysOf(PLANS).map((value) => ({ value, label: `${PLANS[value].label}, $${PLANS[value].perSeat} per seat` }));
	const owners = $derived(members.map(({ id, name }) => ({ value: id, label: name })));
</script>

<Dialog.Root bind:open onOpenChangeComplete={(isOpen) => !isOpen && reset()}>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>New customer</Dialog.Title>
			<Dialog.Description>Starts a trial of 14 days. The contact gets an invitation by email.</Dialog.Description>
		</Dialog.Header>
		<form method="POST" action="/customers?/create" class="grid gap-5" use:enhance>
			<div class="grid gap-5 sm:grid-cols-2">
				<FormField name="name" label="Company" errors={$errors.name}>
					{#snippet children(control)}<Input {...control} bind:value={$form.name} />{/snippet}
				</FormField>
				<FormField name="domain" label="Domain" errors={$errors.domain}>
					{#snippet children(control)}<Input {...control} placeholder="acme.com" bind:value={$form.domain} />{/snippet}
				</FormField>
				<FormField name="contactName" label="Contact" errors={$errors.contactName}>
					{#snippet children(control)}<Input {...control} bind:value={$form.contactName} />{/snippet}
				</FormField>
				<FormField name="contactEmail" label="Email of the contact" errors={$errors.contactEmail}>
					{#snippet children(control)}<Input {...control} type="email" bind:value={$form.contactEmail} />{/snippet}
				</FormField>
				<FormField name="plan" label="Plan" errors={$errors.plan}>
					{#snippet children(control)}<SelectField {control} options={plans} bind:value={$form.plan} />{/snippet}
				</FormField>
				<FormField name="seats" label="Seats" errors={$errors.seats}>
					{#snippet children(control)}<Input {...control} type="number" min="1" bind:value={$form.seats} />{/snippet}
				</FormField>
				<FormField name="ownerId" label="Owner" errors={$errors.ownerId} class="sm:col-span-2">
					{#snippet children(control)}<SelectField {control} options={owners} bind:value={$form.ownerId} />{/snippet}
				</FormField>
			</div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (open = false)}>Cancel</Button>
				<Button type="submit" disabled={$submitting}>Start trial</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
