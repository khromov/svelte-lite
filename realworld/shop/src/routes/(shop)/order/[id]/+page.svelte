<script lang="ts">
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import { scale } from 'svelte/transition';
	import { backOut } from 'svelte/easing';
	import TotalsList from '#lib/components/cart/TotalsList.svelte';
	import OrderLines from '#lib/components/checkout/OrderLines.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const { order, country } = $derived(data);
</script>

<svelte:head>
	<title>Order {order.number} – Tind</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="shell max-w-4xl pt-14">
	<div in:scale={{ start: 0.6, duration: 400, easing: backOut }} class="w-fit"><CircleCheck size={44} strokeWidth={1.5} class="text-pine" aria-hidden="true" /></div>
	<h1 class="mt-5 text-3xl sm:text-4xl">Thank you, {order.address.firstName}</h1>
	<p class="mt-3 text-muted">
		Your order <strong class="text-ink" data-testid="order-number">{order.number}</strong> is on its way to our warehouse. We sent a confirmation to {order.email}.
	</p>

	<div class="mt-10 grid gap-8 md:grid-cols-[1fr_20rem]">
		<section aria-labelledby="lines-title" class="rounded-lg border border-line p-6">
			<h2 id="lines-title" class="mb-5 text-lg">What you ordered</h2>
			<OrderLines lines={order.lines} />
			<div class="mt-6 border-t border-line pt-5"><TotalsList totals={order.totals} discount={order.discount} /></div>
		</section>
		<dl class="space-y-6 text-sm">
			<div>
				<dt class="font-semibold">Expected</dt>
				<dd class="mt-1 text-muted">{order.delivery}<br />{order.shippingMethod.name}</dd>
			</div>
			<div>
				<dt class="font-semibold">Delivered to</dt>
				<dd class="mt-1 text-muted">
					{order.address.firstName}
					{order.address.lastName}<br />
					{order.address.address}<br />
					{#if order.address.apartment}{order.address.apartment}<br />{/if}
					{order.address.postcode}
					{order.address.city}<br />
					{country}
				</dd>
			</div>
			<div>
				<dt class="font-semibold">Paid with</dt>
				<dd class="mt-1 text-muted">Card ending in {order.cardLast4}</dd>
			</div>
		</dl>
	</div>
	<Button href="/shop" class="mt-10">Continue shopping</Button>
</div>
