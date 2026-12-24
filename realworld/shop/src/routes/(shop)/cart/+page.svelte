<script lang="ts">
	import Lock from '@lucide/svelte/icons/lock';
	import { fade } from 'svelte/transition';
	import { getCart } from '#lib/cart.svelte.ts';
	import CartLines from '#lib/components/cart/CartLines.svelte';
	import DiscountForm from '#lib/components/cart/DiscountForm.svelte';
	import FreeShipping from '#lib/components/cart/FreeShipping.svelte';
	import TotalsList from '#lib/components/cart/TotalsList.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Seo from '#lib/components/ui/Seo.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	const cart = getCart();
</script>

<Seo title="Your cart" description="What you are about to order." />

<div class="shell pt-12">
	<h1 class="text-3xl sm:text-4xl">Your cart</h1>
	{#if form && 'message' in form}<p class="mt-4 text-signal" role="alert">{form.message}</p>{/if}

	{#if cart.lines.length}
		<div class="mt-8 grid gap-12 lg:grid-cols-[1fr_24rem]">
			<div class="border-y border-line"><CartLines /></div>
			<section aria-label="Summary" class="space-y-6 self-start rounded-lg border border-line p-6">
				<FreeShipping />
				<DiscountForm />
				<TotalsList totals={cart.totals} discount={cart.discount} />
				<Button href="/checkout" size="lg" class="w-full"><Lock size={17} aria-hidden="true" /> Check out</Button>
			</section>
		</div>
	{:else}
		<div class="mt-8 rounded-lg bg-mist px-6 py-20 text-center" in:fade={{ duration: 200, delay: 200 }}>
			<p class="text-lg font-semibold">Your cart is empty</p>
			<p class="mt-1.5 text-sm text-muted">It keeps what you put in for 30 days.</p>
			<Button href="/shop" class="mt-6">See all products</Button>
		</div>
	{/if}
</div>
