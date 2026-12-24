<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import { flip } from 'svelte/animate';
	import { scale } from 'svelte/transition';
	import type { Facets, FilterValues } from '#lib/filters.ts';
	import { money } from '#lib/format.ts';

	let { facets, filters, onchange }: { facets: Facets; filters: FilterValues; onchange: (filters: FilterValues) => void } = $props();

	const chips = $derived([
		...filters.colours.map((id) => ({
			key: `colour-${id}`,
			label: facets.colours.find((colour) => colour.id === id)?.name ?? id,
			without: { ...filters, colours: filters.colours.filter((other) => other !== id) }
		})),
		...filters.sizes.map((id) => ({
			key: `size-${id}`,
			label: `Size ${id}`,
			without: { ...filters, sizes: filters.sizes.filter((other) => other !== id) }
		})),
		...(filters.min !== null || filters.max !== null
			? [
					{
						key: 'price',
						label: `${money((filters.min ?? facets.price.min) * 100)} – ${money((filters.max ?? facets.price.max) * 100)}`,
						without: { ...filters, min: null, max: null }
					}
				]
			: [])
	]);
</script>

{#if chips.length}
	<ul class="mb-6 flex flex-wrap items-center gap-2" aria-label="Active filters">
		{#each chips as { key, label, without } (key)}
			<li animate:flip={{ duration: 180 }} transition:scale={{ start: 0.85, duration: 150 }}>
				<button
					type="button"
					class="inline-flex items-center gap-1.5 rounded-full bg-mist py-1.5 pr-2.5 pl-3.5 text-sm hover:bg-line"
					aria-label="Remove filter {label}"
					onclick={() => onchange(without)}
				>
					{label}
					<X size={14} aria-hidden="true" />
				</button>
			</li>
		{/each}
		<li>
			<button
				type="button"
				class="px-2 text-sm text-muted underline underline-offset-4 hover:text-ink"
				onclick={() => onchange({ colours: [], sizes: [], min: null, max: null, sort: filters.sort })}>Clear all</button
			>
		</li>
	</ul>
{/if}
