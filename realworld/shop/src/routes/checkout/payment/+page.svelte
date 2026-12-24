<script lang="ts">
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import { slide } from 'svelte/transition';
	import { enhance } from '$app/forms';
	import { getCart } from '#lib/cart.svelte.ts';
	import CardFields from '#lib/components/checkout/CardFields.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import { money } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const cart = getCart();

	let sending = $state(false);

	const errors: Record<string, string> = $derived(form?.errors ?? {});
</script>

<svelte:head><title>Payment – Tind</title></svelte:head>

<dl class="mb-9 grid grid-cols-[4.5rem_1fr_auto] gap-y-2 rounded-lg border border-line p-5 text-sm">
	<dt class="text-muted">Contact</dt>
	<dd>{data.contact.email}</dd>
	<dd><a href="/checkout/details" class="underline underline-offset-4" aria-label="Change contact">Change</a></dd>
	<dt class="text-muted">Delivery</dt>
	<dd>{data.method.name}, expected {data.method.delivery}</dd>
	<dd><a href="/checkout/delivery" class="underline underline-offset-4" aria-label="Change delivery">Change</a></dd>
</dl>

<form
	method="POST"
	novalidate
	{@attach enhance(() => {
		sending = true;
		return async ({ result, update }) => {
			await update();
			sending = false;
			if (result.type === 'redirect' && result.location.startsWith('/order/')) cart.clear();
		};
	})}
>
	<h1 class="text-2xl">Payment</h1>
	{#if form?.message}
		<p class="mt-5 flex items-center gap-2.5 rounded-md bg-signal-soft px-4 py-3 text-sm text-signal" role="alert" transition:slide={{ duration: 180 }}>
			<CircleAlert size={18} class="shrink-0" aria-hidden="true" />
			{form.message}
		</p>
	{/if}
	<div class="mt-6"><CardFields {errors} /></div>

	<label class="mt-6 flex items-start gap-2.5 text-sm">
		<input type="checkbox" name="terms" class="mt-0.5 size-4 accent-pine" aria-invalid={errors.terms ? 'true' : undefined} />
		<span>I agree to the <a href="/help/shipping" class="underline underline-offset-4">terms of sale</a>, including the 60 days to return</span>
	</label>
	{#if errors.terms}<p class="mt-1.5 text-sm text-signal">{errors.terms}</p>{/if}

	<Button type="submit" size="lg" loading={sending} class="mt-8 w-full sm:w-auto">Pay {money(data.order.totals.total)}</Button>
</form>
