<script lang="ts">
	import type { Variant } from '#lib/types.ts';

	let { variant }: { variant: Variant | undefined } = $props();

	const low = $derived(variant !== undefined && variant.stock > 0 && variant.stock <= 4);
</script>

<p class="flex items-center gap-2 text-sm" aria-live="polite">
	{#if variant}
		<span class={['size-2 rounded-full', variant.stock === 0 ? 'bg-muted' : low ? 'bg-star' : 'bg-pine']}></span>
		{#if variant.stock === 0}
			Sold out in this size and colour
		{:else if low}
			Only {variant.stock} left
		{:else}
			In stock, sent within one working day
		{/if}
	{:else}
		<span class="text-muted">Choose a size to see what is in stock</span>
	{/if}
</p>
