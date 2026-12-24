<script lang="ts">
	import Price from '#lib/components/ui/Price.svelte';
	import Stars from '#lib/components/ui/Stars.svelte';
	import { productImage, productSrcset } from '#lib/images.ts';
	import type { ProductSummary } from '#lib/types.ts';
	import WishlistButton from './WishlistButton.svelte';

	interface Props {
		product: ProductSummary;
		/** For the ones that are in view right away */
		eager?: boolean;
		sizes?: string;
	}

	let { product, eager = false, sizes = '(min-width: 1024px) 25vw, 50vw' }: Props = $props();

	let colour = $derived(product.colours[0]);
	const href = $derived(`/product/${product.slug}?colour=${colour.id}`);
</script>

<article class="group relative flex flex-col">
	<div class="relative overflow-hidden rounded-lg bg-mist">
		<img
			src={productImage(product.slug, colour.id)}
			srcset={productSrcset(product.slug, colour.id)}
			{sizes}
			alt="{product.name} in {colour.name.toLowerCase()}"
			width="400"
			height="500"
			loading={eager ? 'eager' : 'lazy'}
			class={['aspect-4/5 w-full object-cover transition-transform duration-500 group-hover:scale-103', product.soldOut && 'opacity-60']}
		/>
		{#if product.soldOut}
			<span class="absolute top-3 left-3 rounded bg-white px-2 py-1 text-xs font-semibold">Sold out</span>
		{:else if product.badge}
			<span class={['absolute top-3 left-3 rounded px-2 py-1 text-xs font-semibold', product.badge === 'Sale' ? 'bg-signal text-white' : 'bg-white']}>
				{product.badge}
			</span>
		{/if}
		<WishlistButton slug={product.slug} name={product.name} class="absolute top-2 right-2 z-10 size-10 bg-white/85 hover:bg-white" />
	</div>

	<div class="mt-3.5 flex grow flex-col">
		<h3 class="text-[0.9375rem] leading-snug font-semibold tracking-normal">
			<a {href} class="after:absolute after:inset-0 hover:underline">{product.name}</a>
		</h3>
		<p class="mt-0.5 text-sm text-muted">{product.tagline}</p>
		<div class="mt-2 flex items-center gap-1.5 text-xs text-muted">
			<Stars rating={product.rating} size={13} />
			<span>{product.reviewCount}</span>
		</div>
		<div class="mt-auto flex items-center justify-between gap-2 pt-2.5">
			<Price price={product.price} compareAt={product.compareAt} from={product.priceVaries} class="text-[0.9375rem] font-semibold" />
			<div class="relative z-10 flex gap-1.5" role="group" aria-label="Colours of {product.name}">
				{#each product.colours as option (option.id)}
					<button
						type="button"
						aria-label={option.name}
						aria-pressed={option.id === colour.id}
						title={option.name}
						class="size-5 rounded-full border border-ink/15 ring-offset-2 transition-shadow hover:ring-1 hover:ring-muted aria-pressed:ring-1 aria-pressed:ring-ink"
						style:background-color={option.hex}
						onclick={() => (colour = option)}
					></button>
				{/each}
			</div>
		</div>
	</div>
</article>
