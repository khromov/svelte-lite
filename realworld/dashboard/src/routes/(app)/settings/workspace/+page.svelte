<script lang="ts">
	import { superForm } from 'sveltekit-superforms/client';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import DateField from '#lib/components/app/date-field.svelte';
	import FormField from '#lib/components/app/form-field.svelte';
	import SelectField from '#lib/components/app/select-field.svelte';
	import DangerZone from '#lib/components/settings/danger-zone.svelte';
	import SettingsCard from '#lib/components/settings/settings-card.svelte';
	import { settingsFormOptions } from '#lib/components/settings/settings-form.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { workspaceSchema } from '#lib/schemas.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	const { form, errors, enhance, submitting } = superForm(data.form, { ...settingsFormOptions, validators: zod4Client(workspaceSchema) });

	const uid = $props.id();
	const currencies = [
		{ value: 'USD', label: 'US dollar' },
		{ value: 'EUR', label: 'Euro' },
		{ value: 'GBP', label: 'British pound' },
		{ value: 'SEK', label: 'Swedish krona' },
		{ value: 'AUD', label: 'Australian dollar' }
	];
</script>

<form method="POST" use:enhance>
	<SettingsCard title="Workspace" description="Applies to everybody who works in it.">
		<div class="grid gap-5 sm:grid-cols-2">
			<FormField name="name" label="Name" errors={$errors.name}>
				{#snippet children(control)}<Input {...control} bind:value={$form.name} />{/snippet}
			</FormField>
			<FormField name="supportEmail" label="Support email" errors={$errors.supportEmail}>
				{#snippet children(control)}<Input {...control} type="email" bind:value={$form.supportEmail} />{/snippet}
			</FormField>
			<FormField name="slug" label="Address" errors={$errors.slug} class="sm:col-span-2">
				{#snippet children(control)}
					<InputGroup.Root>
						<InputGroup.Addon><InputGroup.Text>app.cadence.example/</InputGroup.Text></InputGroup.Addon>
						<InputGroup.Input {...control} class="pl-0.5!" autocapitalize="none" spellcheck="false" bind:value={$form.slug} />
					</InputGroup.Root>
				{/snippet}
			</FormField>
			<FormField name="currency" label="Currency" errors={$errors.currency} description="Of new invoices. Those that were sent stay as they are.">
				{#snippet children(control)}<SelectField {control} options={currencies} bind:value={$form.currency} />{/snippet}
			</FormField>
			<FormField name="fiscalYearStart" label="The next fiscal year starts" errors={$errors.fiscalYearStart}>
				{#snippet children(control)}<DateField {control} bind:value={$form.fiscalYearStart} />{/snippet}
			</FormField>
		</div>

		<Field.Set class="mt-3">
			<Field.Legend variant="label">The week starts on</Field.Legend>
			<RadioGroup.Root name="weekStart" bind:value={$form.weekStart} class="flex gap-6">
				{#each [{ value: 'monday', label: 'Monday' }, { value: 'sunday', label: 'Sunday' }] as day (day.value)}
					<Field.Field orientation="horizontal" class="w-auto">
						<RadioGroup.Item id="{uid}-{day.value}" value={day.value} />
						<Field.Label for="{uid}-{day.value}" class="font-normal">{day.label}</Field.Label>
					</Field.Field>
				{/each}
			</RadioGroup.Root>
		</Field.Set>

		<Field.Field orientation="horizontal" class="mt-3 border-t pt-5">
			<Field.Content>
				<Field.Label for="{uid}-usage">Share usage figures</Field.Label>
				<Field.Description>Which features are used and how often. Never what is in them.</Field.Description>
			</Field.Content>
			<Switch id="{uid}-usage" name="shareUsage" bind:checked={$form.shareUsage} />
		</Field.Field>
		{#snippet footer()}<Button type="submit" disabled={$submitting}>Save workspace</Button>{/snippet}
	</SettingsCard>
</form>

<DangerZone workspace={data.form.data.name} />
