<script lang="ts">
	import Truck from '@lucide/svelte/icons/truck';
	import { getCart } from '#lib/cart.svelte.ts';
	import { money } from '#lib/format.ts';
	import { FREE_SHIPPING_FROM } from '#lib/pricing.ts';

	const cart = getCart();
	const paid = $derived(cart.totals.subtotal - cart.totals.discount);
	const missing = $derived(cart.discount?.freeShipping ? 0 : Math.max(0, FREE_SHIPPING_FROM - paid));
</script>

<div class="rounded-md bg-pine-soft px-4 py-3 text-sm text-pine">
	<p class="flex items-center gap-2">
		<Truck size={17} class="shrink-0" aria-hidden="true" />
		{#if missing > 0}
			<span><strong>{money(missing)}</strong> to go for free delivery</span>
		{:else}
			<span>Your order is delivered for free</span>
		{/if}
	</p>
	<div class="mt-2.5 h-1 overflow-hidden rounded-full bg-white">
		<div class="h-full rounded-full bg-pine transition-[width] duration-500" style:width="{100 - (missing / FREE_SHIPPING_FROM) * 100}%"></div>
	</div>
</div>
