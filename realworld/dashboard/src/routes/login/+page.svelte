<script lang="ts">
	import { enhance } from '$app/forms';
	import EyeIcon from '@lucide/svelte/icons/eye';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import LoaderIcon from '@lucide/svelte/icons/loader-circle';
	import Logo from '#lib/components/app/logo.svelte';
	import SchedulePreview from '#lib/components/app/schedule-preview.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	let submitting = $state(false);
	let showPassword = $state(false);
</script>

<svelte:head><title>Sign in · Cadence</title></svelte:head>

<div class="grid min-h-svh lg:grid-cols-2">
	<main class="flex flex-col p-6 md:p-10">
		<a href="/login" class="flex items-center gap-2.5 font-semibold">
			<Logo class="size-7" />
			Cadence
		</a>

		<div class="m-auto w-full max-w-sm py-12">
			<h1 class="text-2xl font-semibold tracking-tight">Sign in to the admin</h1>
			<p class="text-muted-foreground mt-1.5 text-sm">Customers, revenue and onboarding in one place.</p>

			<form
				method="POST"
				class="mt-8"
				novalidate
				{@attach enhance(() => {
					submitting = true;
					return async ({ update }) => {
						await update({ reset: false });
						submitting = false;
					};
				})}
			>
				<Field.Group class="gap-5">
					<Field.Field data-invalid={!!form?.errors?.email}>
						<Field.Label for="email">Work email</Field.Label>
						<Input
							id="email"
							name="email"
							type="email"
							autocomplete="username"
							placeholder="you@cadence.example"
							value={form?.email ?? ''}
							aria-invalid={!!form?.errors?.email}
							aria-describedby={form?.errors?.email ? 'email-error' : undefined}
						/>
						{#if form?.errors?.email}<Field.Error id="email-error">{form.errors.email}</Field.Error>{/if}
					</Field.Field>

					<Field.Field data-invalid={!!form?.errors?.password}>
						<Field.Label for="password">Password</Field.Label>
						<InputGroup.Root>
							<InputGroup.Input
								id="password"
								name="password"
								type={showPassword ? 'text' : 'password'}
								autocomplete="current-password"
								aria-invalid={!!form?.errors?.password}
								aria-describedby={form?.errors?.password ? 'password-error' : undefined}
							/>
							<InputGroup.Addon align="inline-end">
								<InputGroup.Button
									size="icon-xs"
									aria-label={showPassword ? 'Hide password' : 'Show password'}
									aria-pressed={showPassword}
									onclick={() => (showPassword = !showPassword)}
								>
									{#if showPassword}<EyeOffIcon />{:else}<EyeIcon />{/if}
								</InputGroup.Button>
							</InputGroup.Addon>
						</InputGroup.Root>
						{#if form?.errors?.password}<Field.Error id="password-error">{form.errors.password}</Field.Error>{/if}
					</Field.Field>

					<Field.Field orientation="horizontal">
						<Checkbox id="remember" name="remember" />
						<Field.Label for="remember" class="font-normal">Keep me signed in on this device</Field.Label>
					</Field.Field>

					<Button type="submit" class="w-full" disabled={submitting}>
						{#if submitting}<LoaderIcon class="animate-spin" />{/if}
						Sign in
					</Button>
				</Field.Group>
			</form>

			<p class="bg-muted text-muted-foreground mt-8 rounded-md px-3 py-2.5 text-xs leading-relaxed">
				This is a demo. Sign in with <span class="text-foreground font-medium">robin@cadence.example</span> and
				<span class="text-foreground font-medium">demo-cadence</span>.
			</p>
		</div>
	</main>

	<aside class="hidden bg-[#0e3d7e] text-white lg:flex lg:flex-col lg:justify-between lg:p-12" aria-hidden="true">
		<SchedulePreview />
		<div class="max-w-md">
			<p class="text-xl leading-snug font-medium text-balance">Every shift covered, in every location, before the week starts.</p>
			<p class="mt-3 text-sm text-white/70">168 companies plan their weeks with Cadence.</p>
		</div>
	</aside>
</div>
