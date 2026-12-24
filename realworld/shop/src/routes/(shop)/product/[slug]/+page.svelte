<script lang="ts">
	import ProductDetails from '#lib/components/product/ProductDetails.svelte';
	import ProductRow from '#lib/components/product/ProductRow.svelte';
	import Reviews from '#lib/components/product/Reviews.svelte';
	import Breadcrumbs from '#lib/components/ui/Breadcrumbs.svelte';
	import Seo from '#lib/components/ui/Seo.svelte';
	import { productImage } from '#lib/images.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const { product, category } = $derived(data);
	const image = $derived(productImage(product.slug, product.colours[0].id, 'front', 800));
</script>

<Seo
	title={product.name}
	description="{product.tagline}. {product.description}"
	{image}
	type="product"
	jsonLd={{
		'@type': 'Product',
		name: product.name,
		description: product.description,
		image,
		brand: { '@type': 'Brand', name: 'Tind' },
		aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating, reviewCount: product.reviewCount },
		offers: {
			'@type': 'AggregateOffer',
			priceCurrency: 'EUR',
			lowPrice: Math.min(...product.variants.map(({ price }) => price)) / 100,
			highPrice: Math.max(...product.variants.map(({ price }) => price)) / 100,
			availability: product.variants.some(({ stock }) => stock > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
		}
	}}
/>

<div class="shell pt-6">
	<Breadcrumbs trail={[{ href: '/', label: 'Home' }, { href: `/shop/${category.slug}`, label: category.name }, { label: product.name }]} />

	<div class="mt-6">
		{#key product.slug}
			<ProductDetails {product} />
			<div class="mt-20"><Reviews reviews={data.reviews} rating={product.rating} /></div>
		{/key}
	</div>

	<section class="mt-20 border-t border-line pt-14" aria-labelledby="related-title">
		<h2 id="related-title" class="mb-7 text-2xl">You may also like</h2>
		<ProductRow products={data.related} />
	</section>
</div>
