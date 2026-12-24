<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import { flip } from 'svelte/animate';
	import { scale } from 'svelte/transition';
	import ProductCard from '#lib/components/product/ProductCard.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Seo from '#lib/components/ui/Seo.svelte';
	import { plural } from '#lib/format.ts';
	import { getWishlist } from '#lib/wishlist.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const wishlist = getWishlist();
	// one that is taken off goes away at once, and is back with "Undo"
	const products = $derived(data.products.filter(({ slug }) => wishlist.has(slug)));
</script>

<Seo title="Wishlist" description="The products you saved for later." />

<div class="shell pt-12">
	<h1 class="text-3xl sm:text-4xl">Wishlist</h1>
	{#if products.length}
		<p class="mt-2 mb-9 text-muted">{plural(products.length, 'product')}, kept on this device for 30 days</p>
		<ul class="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
			{#each products as product (product.slug)}
				<li class="flex *:grow" animate:flip={{ duration: 250 }} out:scale={{ start: 0.9, duration: 180 }}><ProductCard {product} eager /></li>
			{/each}
		</ul>
	{:else}
		<div class="mt-9 flex flex-col items-center rounded-lg bg-mist px-6 py-20 text-center">
			<Heart size={34} strokeWidth={1.4} class="text-muted" aria-hidden="true" />
			<p class="mt-5 text-lg font-semibold">Nothing saved yet</p>
			<p class="mt-1.5 max-w-xs text-sm text-muted">Tap the heart on a product to find it here later.</p>
			<Button href="/shop" class="mt-6">See all products</Button>
		</div>
	{/if}
</div>
