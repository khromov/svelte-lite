<script lang="ts">
	import { superForm } from 'sveltekit-superforms/client';
	import SettingsCard from '#lib/components/settings/settings-card.svelte';
	import { settingsFormOptions } from '#lib/components/settings/settings-form.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	const { form, enhance, submitting } = superForm(data.form, settingsFormOptions);

	const uid = $props.id();
	const events = [
		{ key: 'paymentFailed', label: 'A payment is declined', hint: 'Of a customer that you own' },
		{ key: 'trialEnding', label: 'A trial is about to end', hint: 'Three days before, and on the day' },
		{ key: 'healthDrop', label: 'A health score drops', hint: 'By more than 15 points in a week' },
		{ key: 'boardAssigned', label: 'A task is assigned to you', hint: 'On the onboarding board' },
		{ key: 'weeklyReport', label: 'The weekly report is ready', hint: 'On Monday morning' }
	] as const;
	const digests = [
		{ value: 'instant', label: 'Right away', hint: 'An email for each' },
		{ value: 'daily', label: 'Once a day', hint: 'At 8 in the morning' },
		{ value: 'weekly', label: 'Once a week', hint: 'On Monday' }
	];
</script>

<form method="POST" use:enhance>
	<SettingsCard title="Notifications" description="For you alone. The others have their own.">
		<Field.Set>
			<Field.Legend variant="label">Tell me when</Field.Legend>
			<Field.Group class="gap-4">
				{#each events as event (event.key)}
					<Field.Field orientation="horizontal">
						<Field.Content>
							<Field.Label for="{uid}-{event.key}">{event.label}</Field.Label>
							<Field.Description>{event.hint}</Field.Description>
						</Field.Content>
						<Switch id="{uid}-{event.key}" name={event.key} bind:checked={$form[event.key]} />
					</Field.Field>
				{/each}
			</Field.Group>
		</Field.Set>
		<Field.Set class="mt-3 border-t pt-5">
			<Field.Legend variant="label">By email</Field.Legend>
			<RadioGroup.Root name="digest" bind:value={$form.digest} class="grid gap-3 sm:grid-cols-3">
				{#each digests as digest (digest.value)}
					<Field.Label for="{uid}-{digest.value}">
						<Field.Field orientation="horizontal">
							<Field.Content>
								<Field.Title>{digest.label}</Field.Title>
								<Field.Description>{digest.hint}</Field.Description>
							</Field.Content>
							<RadioGroup.Item id="{uid}-{digest.value}" value={digest.value} />
						</Field.Field>
					</Field.Label>
				{/each}
			</RadioGroup.Root>
		</Field.Set>
		{#snippet footer()}<Button type="submit" disabled={$submitting}>Save notifications</Button>{/snippet}
	</SettingsCard>
</form>
