<script lang="ts">
	import { slide } from 'svelte/transition';
	import { enhance } from '$app/forms';
	import Button from '#lib/components/ui/Button.svelte';
	import { money } from '#lib/format.ts';
	import { FREE_SHIPPING_FROM } from '#lib/pricing.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// svelte-ignore state_referenced_locally
	let method = $state(data.method);
	// svelte-ignore state_referenced_locally
	let note = $state(data.note);
	// svelte-ignore state_referenced_locally
	let withNote = $state(data.note !== '');
	let sending = $state(false);

	const { totals, discount } = $derived(data.order);
	const free = $derived(discount?.freeShipping || totals.subtotal - totals.discount >= FREE_SHIPPING_FROM);
</script>

<svelte:head><title>Delivery – Tind</title></svelte:head>

<dl class="mb-9 grid grid-cols-[4.5rem_1fr_auto] gap-y-2 rounded-lg border border-line p-5 text-sm">
	<dt class="text-muted">Contact</dt>
	<dd>{data.contact.email}</dd>
	<dd><a href="/checkout/details" class="underline underline-offset-4" aria-label="Change contact">Change</a></dd>
	<dt class="text-muted">Send to</dt>
	<dd class="col-span-2">{data.contact.address}, {data.contact.postcode} {data.contact.city}, {data.country}</dd>
</dl>

<form
	method="POST"
	{@attach enhance(() => {
		sending = true;
		return async ({ update }) => {
			await update();
			sending = false;
		};
	})}
>
	<fieldset>
		<legend class="text-2xl font-bold tracking-tight">How should we send it?</legend>
		<div class="mt-6 space-y-3">
			{#each data.methods as { id, name, description, price, delivery } (id)}
				<label
					class="flex cursor-pointer items-center gap-4 rounded-lg border border-line p-4 transition-colors hover:border-muted has-checked:border-pine has-checked:bg-pine-soft/50 has-checked:ring-1 has-checked:ring-pine"
				>
					<input type="radio" name="method" value={id} bind:group={method} class="size-4 accent-pine" />
					<span class="grow text-sm">
						<span class="block font-semibold">{name}</span>
						<span class="text-muted">{description}, expected {delivery}</span>
					</span>
					<span class="text-sm font-semibold">{id === 'standard' && free ? 'Free' : money(price)}</span>
				</label>
			{/each}
		</div>
	</fieldset>
	{#if form?.errors.method}<p class="mt-2 text-sm text-signal">{form.errors.method}</p>{/if}

	<label class="mt-6 flex items-center gap-2.5 text-sm">
		<input type="checkbox" bind:checked={withNote} class="size-4 accent-pine" />
		Add a note for the courier
	</label>
	{#if withNote}
		<div transition:slide={{ duration: 180 }}>
			<textarea name="note" rows="3" maxlength="200" bind:value={note} class="field mt-3" aria-label="Note for the courier" placeholder="The bell does not work, please knock"></textarea>
		</div>
	{/if}

	<Button type="submit" size="lg" loading={sending} class="mt-8 w-full sm:w-auto">Continue to payment</Button>
</form>
