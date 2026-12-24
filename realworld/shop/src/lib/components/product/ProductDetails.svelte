<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import Truck from '@lucide/svelte/icons/truck';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import Wrench from '@lucide/svelte/icons/wrench';
	import { fly } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { inView } from '#lib/attachments.ts';
	import { getCart } from '#lib/cart.svelte.ts';
	import Accordion from '#lib/components/ui/Accordion.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Price from '#lib/components/ui/Price.svelte';
	import Quantity from '#lib/components/ui/Quantity.svelte';
	import Stars from '#lib/components/ui/Stars.svelte';
	import { money, plural } from '#lib/format.ts';
	import { FREE_SHIPPING_FROM, MAX_QUANTITY } from '#lib/pricing.ts';
	import { toasts } from '#lib/toasts.svelte.ts';
	import type { Product } from '#lib/types.ts';
	import { getWishlist } from '#lib/wishlist.svelte.ts';
	import Gallery from './Gallery.svelte';
	import StockNote from './StockNote.svelte';
	import VariantPicker from './VariantPicker.svelte';

	let { product }: { product: Product } = $props();

	const cart = getCart();
	const wishlist = getWishlist();

	// a page of another product creates the component anew
	const requested = page.url.searchParams.get('colour');
	// svelte-ignore state_referenced_locally
	let colourId = $state((product.colours.find(({ id }) => id === requested) ?? product.colours[0]).id);
	// svelte-ignore state_referenced_locally
	let size = $state<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
	let quantity = $state(1);
	let asked = $state(false);
	let buttonVisible = $state(true);

	const colour = $derived(product.colours.find(({ id }) => id === colourId)!);
	const variant = $derived(product.variants.find((variant) => variant.colour === colourId && variant.size === size));
	// before a size is chosen, the price is that of the cheapest one
	const shown = $derived(
		variant ??
			product.variants.filter((variant) => variant.colour === colourId).reduce((lowest, variant) => (variant.price < lowest.price ? variant : lowest))
	);
	const priceVaries = $derived(!variant && product.variants.some((variant) => variant.colour === colourId && variant.price !== shown.price));
	const max = $derived(Math.min(MAX_QUANTITY, variant?.stock || 1));
	const saved = $derived(wishlist.has(product.slug));

	$effect(() => {
		if (quantity > max) quantity = max;
	});

	function setColour(id: string) {
		colourId = id;
		// the address can be shared, and going back does not step through the colours
		const url = new URL(page.url.href);
		url.searchParams.set('colour', id);
		goto(url, { shallow: true, replace: true });
	}

	function add(event: SubmitEvent) {
		event.preventDefault();
		if (!variant) {
			asked = true;
			return;
		}

		const { sku, price, compareAt, stock } = variant;
		const complete = cart.add({ sku, slug: product.slug, name: product.name, colour, size: variant.size, price, compareAt, stock, quantity });
		quantity = 1;
		cart.open = true;
		if (!complete) toasts.show(`That is all we can send you: ${plural(max, 'piece')}`, { tone: 'info' });
	}
</script>

<div class="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
	<Gallery {product} {colour} />

	<div>
		{#if product.badge}
			<p class={['mb-2 text-sm font-semibold', product.badge === 'Sale' ? 'text-signal' : 'text-pine']}>{product.badge}</p>
		{/if}
		<h1 class="text-3xl sm:text-4xl">{product.name}</h1>
		<p class="mt-1.5 text-muted">{product.tagline}</p>
		<a href="#reviews" class="mt-3 inline-flex items-center gap-2 text-sm hover:underline">
			<Stars rating={product.rating} />
			{product.rating} <span class="text-muted">({plural(product.reviewCount, 'review')})</span>
		</a>
		<p class="mt-5 text-2xl font-semibold" data-testid="price"><Price price={shown.price} compareAt={shown.compareAt} from={priceVaries} /></p>

		<form method="POST" action="/cart?/add" class="mt-7" onsubmit={add} id="buy">
			<input type="hidden" name="product" value={product.slug} />
			<input type="hidden" name="quantity" value={quantity} />
			<VariantPicker {product} bind:colour={() => colourId, setColour} bind:size error={asked && !variant ? 'Choose a size first' : undefined} />

			<div class="mt-6"><StockNote {variant} /></div>

			<div class="mt-5 flex gap-3" {@attach inView((visible) => (buttonVisible = visible))}>
				<Quantity bind:value={quantity} {max} />
				<Button type="submit" class="h-12 grow" disabled={variant?.stock === 0}>
					{variant?.stock === 0 ? 'Sold out' : 'Add to cart'}
				</Button>
				<Button
					variant="secondary"
					class="size-12 shrink-0 border-line px-0!"
					aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
					aria-pressed={saved}
					onclick={() => wishlist.toggle(product.slug)}
				>
					<Heart size={20} class={saved ? 'fill-signal text-signal' : ''} />
				</Button>
			</div>
		</form>

		<ul class="mt-7 space-y-2.5 rounded-lg bg-mist p-5 text-sm">
			<li class="flex gap-3"><Truck size={18} class="shrink-0 text-pine" aria-hidden="true" /> Free delivery from {money(FREE_SHIPPING_FROM)}</li>
			<li class="flex gap-3"><Undo2 size={18} class="shrink-0 text-pine" aria-hidden="true" /> 60 days to change your mind</li>
			<li class="flex gap-3"><Wrench size={18} class="shrink-0 text-pine" aria-hidden="true" /> Repairs for as long as you own it</li>
		</ul>

		<div class="mt-8 border-t border-line">
			<Accordion title="Description" open>
				<p>{product.description}</p>
				<ul class="mt-3 list-disc space-y-1 pl-5">
					{#each product.features as feature (feature)}<li>{feature}</li>{/each}
				</ul>
			</Accordion>
			<Accordion title="Material and care">
				<p>{product.material}</p>
				<ul class="mt-3 list-disc space-y-1 pl-5">
					{#each product.care as instruction (instruction)}<li>{instruction}</li>{/each}
				</ul>
			</Accordion>
			<Accordion title="Delivery and returns">
				<p>
					Orders before 14:00 leave our warehouse in Lillehammer the same day. Standard delivery takes 2–6 working days, depending on the country. Send
					it back within 60 days for a refund, with the label that comes in the box.
				</p>
			</Accordion>
		</div>
	</div>
</div>

{#if !buttonVisible}
	<div class="fixed inset-x-0 bottom-0 z-20 flex items-center gap-4 border-t border-line bg-white px-4 py-3 shadow-lg lg:hidden" transition:fly={{ y: 80, duration: 200 }}>
		<div class="grow">
			<p class="text-sm font-semibold">{product.name}</p>
			<Price price={shown.price} compareAt={shown.compareAt} class="text-sm" />
		</div>
		<Button type="submit" form="buy" disabled={variant?.stock === 0}>Add to cart</Button>
	</div>
{/if}
