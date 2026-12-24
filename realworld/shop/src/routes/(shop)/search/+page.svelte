<script lang="ts">
	import ProductRow from '#lib/components/product/ProductRow.svelte';
	import Seo from '#lib/components/ui/Seo.svelte';
	import { plural } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Seo title={data.query ? `Search: ${data.query}` : 'Search'} description="Search everything we make." />
<svelte:head><meta name="robots" content="noindex" /></svelte:head>

<div class="shell pt-12">
	{#if data.products.length}
		<h1 class="text-3xl">Results for “{data.query}”</h1>
		<p class="mt-2 mb-9 text-muted" aria-live="polite">{plural(data.products.length, 'product')}</p>
		<ProductRow products={data.products} eager />
	{:else}
		<h1 class="text-3xl">{data.query ? `Nothing found for “${data.query}”` : 'What are you looking for?'}</h1>
		<p class="mt-2 max-w-lg text-muted">Try the kind of thing it is, like “jacket” or “socks”, or a colour. Meanwhile, this is what others buy:</p>
		<div class="mt-9"><ProductRow products={data.instead} eager /></div>
	{/if}
</div>
