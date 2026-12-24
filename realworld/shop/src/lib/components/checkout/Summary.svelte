<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { slide } from 'svelte/transition';
	import { MediaQuery } from 'svelte/reactivity';
	import TotalsList from '#lib/components/cart/TotalsList.svelte';
	import { money } from '#lib/format.ts';
	import type { CartLine, Discount, Totals } from '#lib/types.ts';
	import OrderLines from './OrderLines.svelte';

	let { lines, totals, discount }: { lines: CartLine[]; totals: Totals; discount: Discount | null } = $props();

	// on a phone the summary is folded, above the form
	const desktop = new MediaQuery('min-width: 64rem', true);
	let open = $state(false);
</script>

<aside aria-label="Your order" class="rounded-lg bg-mist lg:sticky lg:top-8 lg:self-start">
	{#if !desktop.current}
		<button type="button" class="flex w-full items-center gap-2 p-4 text-sm font-medium" aria-expanded={open} onclick={() => (open = !open)}>
			{open ? 'Hide' : 'Show'} your order
			<ChevronDown size={16} class={['transition-transform', open && 'rotate-180']} aria-hidden="true" />
			<span class="ml-auto text-base font-bold">{money(totals.total)}</span>
		</button>
	{/if}
	{#if desktop.current || open}
		<div transition:slide={{ duration: 200 }}>
			<div class="space-y-6 p-6 pt-3 lg:pt-6">
				<h2 class="text-lg max-lg:sr-only">Your order</h2>
				<OrderLines {lines} />
				<div class="border-t border-line pt-5"><TotalsList {totals} {discount} /></div>
			</div>
		</div>
	{/if}
</aside>
