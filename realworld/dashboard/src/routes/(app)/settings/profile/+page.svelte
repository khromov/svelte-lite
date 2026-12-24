<script lang="ts">
	import { superForm } from 'sveltekit-superforms/client';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import ComboboxField from '#lib/components/app/combobox-field.svelte';
	import FormField from '#lib/components/app/form-field.svelte';
	import MemberAvatar from '#lib/components/app/member-avatar.svelte';
	import SettingsCard from '#lib/components/settings/settings-card.svelte';
	import { settingsFormOptions } from '#lib/components/settings/settings-form.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { profileSchema } from '#lib/schemas.js';
	import { TIME_ZONES } from '#lib/timezones.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	const { form, errors, enhance, submitting } = superForm(data.form, { ...settingsFormOptions, validators: zod4Client(profileSchema) });
</script>

<form method="POST" use:enhance>
	<SettingsCard title="Profile" description="What your colleagues and your customers see of you.">
		<div class="mb-2 flex items-center gap-4">
			<MemberAvatar member={{ name: $form.name || '?', hue: data.member.hue }} class="size-14 text-2xl" />
			<div class="text-sm">
				<p class="font-medium">{$form.name}</p>
				<p class="text-muted-foreground">{data.member.email}</p>
			</div>
		</div>
		<div class="grid gap-5 sm:grid-cols-2">
			<FormField name="name" label="Name" errors={$errors.name}>
				{#snippet children(control)}<Input {...control} autocomplete="name" bind:value={$form.name} />{/snippet}
			</FormField>
			<FormField name="title" label="Job title" errors={$errors.title}>
				{#snippet children(control)}<Input {...control} autocomplete="organization-title" bind:value={$form.title} />{/snippet}
			</FormField>
			<FormField name="phone" label="Phone" errors={$errors.phone}>
				{#snippet children(control)}<Input {...control} type="tel" autocomplete="tel" bind:value={$form.phone} />{/snippet}
			</FormField>
			<FormField name="timezone" label="Time zone" errors={$errors.timezone}>
				{#snippet children(control)}<ComboboxField {control} options={TIME_ZONES} bind:value={$form.timezone} />{/snippet}
			</FormField>
			<FormField name="bio" label="About you" errors={$errors.bio} description="{160 - $form.bio.length} characters left" class="sm:col-span-2">
				{#snippet children(control)}<Textarea {...control} rows={3} bind:value={$form.bio} />{/snippet}
			</FormField>
		</div>
		{#snippet footer()}<Button type="submit" disabled={$submitting}>Save profile</Button>{/snippet}
	</SettingsCard>
</form>
