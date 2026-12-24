<script lang="ts">
	import { money } from '#lib/format.ts';
	import { productImage } from '#lib/images.ts';
	import type { CartLine } from '#lib/types.ts';

	let { lines }: { lines: CartLine[] } = $props();
</script>

<ul class="space-y-4">
	{#each lines as line (line.sku)}
		<li class="flex items-center gap-4">
			<div class="relative shrink-0">
				<img src={productImage(line.slug, line.colour.id)} alt="" width="64" height="80" class="aspect-4/5 w-16 rounded-md border border-line bg-white object-cover" />
				<span class="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">
					<span class="sr-only">Quantity:</span>{line.quantity}
				</span>
			</div>
			<div class="grow text-sm">
				<p class="font-semibold">{line.name}</p>
				<p class="text-muted">{line.colour.name}{line.size === 'One size' ? '' : `, ${line.size}`}</p>
			</div>
			<p class="text-sm">{money(line.price * line.quantity)}</p>
		</li>
	{/each}
</ul>
