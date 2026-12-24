<script lang="ts">
	import EmblaCarousel, { type EmblaCarouselType } from 'embla-carousel';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Maximize2 from '@lucide/svelte/icons/maximize-2';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import { productImage, productSrcset } from '#lib/images.ts';
	import type { Colour, Product } from '#lib/types.ts';

	let { product, colour }: { product: Pick<Product, 'slug' | 'name' | 'views'>; colour: Colour } = $props();

	const captions = { front: 'from the front', back: 'from the back', detail: 'up close' };

	const images = $derived(
		product.views.map((view) => ({
			view,
			alt: `${product.name} in ${colour.name.toLowerCase()}, ${captions[view]}`,
			thumbnail: productImage(product.slug, colour.id, view),
			large: productImage(product.slug, colour.id, view, 800),
			srcset: productSrcset(product.slug, colour.id, view)
		}))
	);

	let embla = $state.raw<EmblaCarouselType>();
	let selected = $state(0);
	let zoomed = $state(false);

	function carousel(node: HTMLElement) {
		const api = EmblaCarousel(node, { loop: true });
		api.on('select', () => (selected = api.selectedScrollSnap()));
		embla = api;
		return () => api.destroy();
	}
</script>

<div class="flex flex-col-reverse gap-4 md:flex-row">
	<ul class="flex shrink-0 gap-3 md:flex-col" aria-label="Pictures of {product.name}">
		{#each images as image, i (image.view)}
			<li>
				<button
					type="button"
					aria-label="Show {product.name} {captions[image.view]}"
					aria-current={i === selected ? 'true' : undefined}
					class="block overflow-hidden rounded-md border-2 border-transparent bg-mist transition-colors hover:border-line aria-[current=true]:border-ink"
					onclick={() => embla?.scrollTo(i)}
				>
					<img src={image.thumbnail} alt="" width="72" height="90" class="aspect-4/5 w-16 object-cover md:w-18" />
				</button>
			</li>
		{/each}
	</ul>

	<div class="relative w-full min-w-0 grow md:self-start">
		<div class="overflow-hidden rounded-lg bg-mist" {@attach carousel}>
			<div class="flex">
				{#each images as image, i (image.view)}
					<img
						src={image.large}
						srcset={image.srcset}
						sizes="(min-width: 1024px) 45vw, 100vw"
						alt={image.alt}
						width="800"
						height="1000"
						fetchpriority={i === 0 ? 'high' : undefined}
						loading={i === 0 ? 'eager' : 'lazy'}
						class="aspect-4/5 min-w-0 shrink-0 grow-0 basis-full object-cover"
					/>
				{/each}
			</div>
		</div>
		<div class="absolute right-4 bottom-4 flex gap-2">
			<IconButton label="Previous picture" class="bg-white shadow-sm" onclick={() => embla?.scrollPrev()}><ChevronLeft size={20} /></IconButton>
			<IconButton label="Next picture" class="bg-white shadow-sm" onclick={() => embla?.scrollNext()}><ChevronRight size={20} /></IconButton>
			<IconButton label="Enlarge picture" class="bg-white shadow-sm" onclick={() => (zoomed = true)}><Maximize2 size={18} /></IconButton>
		</div>
	</div>
</div>

<Modal bind:open={zoomed} title={product.name} class="max-w-3xl">
	<img src={images[selected].large} alt={images[selected].alt} width="800" height="1000" class="mx-auto max-h-[78dvh] w-auto rounded" />
</Modal>
