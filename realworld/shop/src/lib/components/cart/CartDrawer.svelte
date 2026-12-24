<script lang="ts">
	import ShoppingBag from '@lucide/svelte/icons/shopping-bag';
	import { afterNavigate } from '$app/navigation';
	import { getCart } from '#lib/cart.svelte.ts';
	import Button from '#lib/components/ui/Button.svelte';
	import Drawer from '#lib/components/ui/Drawer.svelte';
	import CartLines from './CartLines.svelte';
	import DiscountForm from './DiscountForm.svelte';
	import FreeShipping from './FreeShipping.svelte';
	import TotalsList from './TotalsList.svelte';

	const cart = getCart();

	afterNavigate(() => {
		cart.open = false;
	});
</script>

{#snippet summary()}
	<div class="mb-4"><DiscountForm /></div>
	<TotalsList totals={cart.totals} discount={cart.discount} />
	<div class="mt-5 grid grid-cols-2 gap-3">
		<Button href="/cart" variant="secondary">View cart</Button>
		<Button href="/checkout">Check out</Button>
	</div>
{/snippet}

<Drawer bind:open={cart.open} title="Your cart ({cart.totals.count})" footer={cart.lines.length ? summary : undefined}>
	{#if cart.lines.length}
		<div class="pt-5"><FreeShipping /></div>
		<CartLines />
	{:else}
		<div class="flex h-full flex-col items-center justify-center pb-16 text-center">
			<ShoppingBag size={36} strokeWidth={1.4} class="text-muted" aria-hidden="true" />
			<p class="mt-5 text-lg font-semibold">Nothing in here yet</p>
			<p class="mt-1.5 max-w-64 text-sm text-muted">Start with the things people buy again when they lose them.</p>
			<Button href="/shop" class="mt-6">See all products</Button>
		</div>
	{/if}
</Drawer>
