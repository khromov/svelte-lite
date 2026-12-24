<script lang="ts">
	import type { ProductSummary } from '#lib/types.ts';
	import ProductCard from './ProductCard.svelte';

	let { products, eager = false }: { products: ProductSummary[]; eager?: boolean } = $props();
</script>

<ul class="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
	{#each products as product (product.slug)}
		<li class="flex *:grow"><ProductCard {product} {eager} /></li>
	{/each}
</ul>
