<script lang="ts">
	import type { Product } from '#lib/types.ts';
	import SizeGuide from './SizeGuide.svelte';

	interface Props {
		product: Product;
		colour: string;
		size: string | null;
		/** Asks for a size when one is missing */
		error?: string;
	}

	let { product, colour = $bindable(), size = $bindable(), error }: Props = $props();

	const id = $props.id();
	const stock = (size: string) => product.variants.find((variant) => variant.colour === colour && variant.size === size)?.stock ?? 0;
</script>

<fieldset>
	<legend class="text-sm">
		<span class="font-semibold">Colour</span>
		<span class="ml-1.5 text-muted">{product.colours.find((option) => option.id === colour)?.name}</span>
	</legend>
	<div class="mt-3 flex gap-3">
		{#each product.colours as option (option.id)}
			<label
				class="relative size-9 cursor-pointer rounded-full border border-ink/15 ring-offset-2 has-checked:ring-2 has-checked:ring-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-pine"
				style:background-color={option.hex}
				title={option.name}
			>
				<input type="radio" name="colour" class="sr-only" bind:group={colour} value={option.id} aria-label={option.name} />
			</label>
		{/each}
	</div>
</fieldset>

{#if product.sizes.length > 1}
	<fieldset class="mt-7" aria-describedby={error ? `${id}-error` : undefined}>
		<legend class="float-left text-sm font-semibold">Size</legend>
		{#if product.sizes.includes('XL')}<div class="text-right"><SizeGuide /></div>{/if}
		<div class="clear-both mt-3 grid grid-cols-[repeat(auto-fit,minmax(4rem,1fr))] gap-2">
			{#each product.sizes as option (option)}
				{const available = $derived(stock(option) > 0)}
				<label
					class={[
						'flex h-12 items-center justify-center rounded-md border text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-pine',
						available ? 'cursor-pointer hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white' : 'cursor-not-allowed bg-mist text-muted line-through',
						error ? 'border-signal' : 'border-line'
					]}
				>
					<input type="radio" name="size" class="sr-only" bind:group={size} value={option} disabled={!available} />
					{option}
				</label>
			{/each}
		</div>
		{#if error}<p id="{id}-error" class="mt-2 text-sm text-signal" role="alert">{error}</p>{/if}
	</fieldset>
{/if}
