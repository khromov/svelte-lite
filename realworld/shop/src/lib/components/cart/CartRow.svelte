<script lang="ts">
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { getCart } from '#lib/cart.svelte.ts';
	import Price from '#lib/components/ui/Price.svelte';
	import Quantity from '#lib/components/ui/Quantity.svelte';
	import { productImage } from '#lib/images.ts';
	import { MAX_QUANTITY } from '#lib/pricing.ts';
	import { toasts } from '#lib/toasts.svelte.ts';
	import type { CartLine } from '#lib/types.ts';

	let { line }: { line: CartLine } = $props();

	const cart = getCart();
	const href = $derived(`/product/${line.slug}?colour=${line.colour.id}`);

	function remove() {
		const undo = cart.remove(line.sku);
		toasts.show(`${line.name} removed`, { tone: 'info', action: { label: 'Undo', run: undo } });
	}
</script>

<div class="flex gap-4 py-5">
	<a {href} class="shrink-0" tabindex="-1" aria-hidden="true">
		<img src={productImage(line.slug, line.colour.id)} alt="" width="88" height="110" class="aspect-4/5 w-22 rounded-md bg-mist object-cover" />
	</a>
	<div class="flex grow flex-col">
		<div class="flex justify-between gap-3">
			<a {href} class="text-sm font-semibold hover:underline">{line.name}</a>
			<Price
				price={line.price * line.quantity}
				compareAt={line.compareAt && line.compareAt * line.quantity}
				class="shrink-0 text-right text-sm font-semibold"
			/>
		</div>
		<p class="mt-0.5 text-sm text-muted">{line.colour.name}{line.size === 'One size' ? '' : `, ${line.size}`}</p>
		{#if line.quantity >= line.stock}
			<p class="mt-1 text-xs text-signal">These are the last ones</p>
		{/if}
		<div class="mt-auto flex items-center justify-between pt-3">
			<Quantity
				size="sm"
				label="Quantity of {line.name}"
				max={Math.min(line.stock, MAX_QUANTITY)}
				bind:value={() => line.quantity, (quantity) => cart.setQuantity(line.sku, quantity)}
			/>
			<button type="button" class="rounded p-2 text-muted transition-colors hover:bg-mist hover:text-signal" aria-label="Remove {line.name}" onclick={remove}>
				<Trash2 size={17} />
			</button>
		</div>
	</div>
</div>
