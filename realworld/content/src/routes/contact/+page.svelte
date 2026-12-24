<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '#lib/components/Button.svelte';
	import Field from '#lib/components/Field.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { site } from '#lib/site.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let pending = $state(false);

	const values = $derived(form && 'values' in form ? form.values : undefined);
	const errors = $derived(form && 'errors' in form ? form.errors : undefined);
	let length = $derived(values?.message?.length ?? 0);
</script>

<Seo
	title="Contact"
	description="Write to the people who build Wayside, about a trial, a price or a problem. We answer within a working day."
/>

<section class="wrap">
	<div class="intro">
		<h1>Talk to an engineer</h1>
		<p class="lede">
			There is no sales team to get past. Whoever answers has worked on the thing that you are
			asking about, usually within a working day.
		</p>
		<dl>
			<div>
				<dt>By email</dt>
				<dd><a href="mailto:{site.email}">{site.email}</a></dd>
			</div>
			<div>
				<dt>Something is broken</dt>
				<dd>Use the number in your dashboard. It wakes somebody up.</dd>
			</div>
			<div>
				<dt>By post</dt>
				<dd>Vlampijpstraat 40, 3534 AR Utrecht, the Netherlands</dd>
			</div>
		</dl>
	</div>

	{#if form && 'sent' in form}
		<div class="sent" role="status">
			<h2>Thank you, {form.name}</h2>
			<p>Your message is with us, and the answer goes to {form.email}.</p>
		</div>
	{:else}
		<form
			method="POST"
			novalidate
			{@attach enhance(() => {
				pending = true;
				return async ({ update, formElement, result }) => {
					await update({ reset: false });
					pending = false;
					if (result.type === 'failure') {
						formElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
					}
				};
			})}
		>
			<div class="pair">
				<Field label="Name" error={errors?.name?.[0]}>
					{#snippet control(attributes)}
						<input {...attributes} name="name" autocomplete="name" value={values?.name ?? ''} />
					{/snippet}
				</Field>
				<Field label="Email" error={errors?.email?.[0]}>
					{#snippet control(attributes)}
						<input
							{...attributes}
							name="email"
							type="email"
							autocomplete="email"
							value={values?.email ?? ''}
						/>
					{/snippet}
				</Field>
			</div>
			<Field label="Company" optional error={errors?.company?.[0]}>
				{#snippet control(attributes)}
					<input
						{...attributes}
						name="company"
						autocomplete="organization"
						value={values?.company ?? ''}
					/>
				{/snippet}
			</Field>
			<Field label="What is it about?" error={errors?.topic?.[0]}>
				{#snippet control(attributes)}
					<select {...attributes} name="topic" value={values?.topic ?? data.topic}>
						<option value="" disabled>Choose one</option>
						<option value="trial">Trying it out</option>
						<option value="sales">Prices and contracts</option>
						<option value="support">Help with something that exists</option>
						<option value="other">Something else</option>
					</select>
				{/snippet}
			</Field>
			<Field
				label="Message"
				error={errors?.message?.[0]}
				hint="{length} of 4,000 characters"
			>
				{#snippet control(attributes)}
					<textarea
						{...attributes}
						name="message"
						rows="6"
						value={values?.message ?? ''}
						oninput={(event) => (length = event.currentTarget.value.length)}
					></textarea>
				{/snippet}
			</Field>
			<Button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send'}</Button>
		</form>
	{/if}
</section>

<style>
	section {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: 3rem clamp(2rem, 7vw, 7rem);
		align-items: start;
		padding-block: clamp(3rem, 7vw, 5.5rem) var(--section);
	}

	.lede {
		margin-top: 1.25rem;
	}

	dl {
		display: grid;
		gap: 1.25rem;
		margin-top: 2.5rem;
	}

	dt {
		font-weight: 700;
	}

	dd {
		color: var(--ink-soft);
	}

	form {
		display: grid;
		gap: 1.375rem;
		justify-items: start;
		padding: clamp(1.5rem, 4vw, 2.5rem);
		border: 1px solid var(--rule);
		border-top: 6px solid var(--sign);
		border-radius: 0 0 12px 12px;
		background: var(--surface);
	}

	.pair {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: 1.375rem;
		width: 100%;
	}

	.sent {
		padding: clamp(1.75rem, 5vw, 3.5rem);
		border: 4px solid var(--on-sign);
		border-radius: var(--radius-sign);
		outline: 6px solid var(--sign);
		background: var(--sign);
		color: var(--on-sign);
	}

	.sent p {
		margin-top: 0.75rem;
		font-size: 1.1875rem;
	}

	@media (max-width: 54rem) {
		section {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
