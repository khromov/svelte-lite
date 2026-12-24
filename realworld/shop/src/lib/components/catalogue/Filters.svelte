<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import type { Facets, FilterValues } from '#lib/filters.ts';
	import PriceRange from './PriceRange.svelte';

	let { facets, filters, onchange }: { facets: Facets; filters: FilterValues; onchange: (filters: FilterValues) => void } = $props();

	const toggle = (values: string[], value: string) => (values.includes(value) ? values.filter((other) => other !== value) : [...values, value]);
</script>

<div class="divide-y divide-line">
	<fieldset class="pb-7">
		<legend class="mb-3.5 text-sm font-semibold">Colour</legend>
		<ul class="space-y-2.5">
			{#each facets.colours as { id, name, hex, count } (id)}
				{const checked = $derived(filters.colours.includes(id))}
				<li>
					<label class={['flex cursor-pointer items-center gap-3 text-sm', !count && !checked && 'text-muted/60']}>
						<input
							type="checkbox"
							class="peer sr-only"
							{checked}
							disabled={!count && !checked}
							onchange={() => onchange({ ...filters, colours: toggle(filters.colours, id) })}
						/>
						<span
							class="flex size-5 items-center justify-center rounded-full border border-ink/15 ring-offset-2 peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-pine"
							style:background-color={hex}
						></span>
						<span class={['grow', checked && 'font-semibold']}>{name}</span>
						<span class="text-muted tabular-nums">{count}</span>
					</label>
				</li>
			{/each}
		</ul>
	</fieldset>

	<fieldset class="py-7">
		<legend class="float-left mb-3.5 w-full text-sm font-semibold">Size in stock</legend>
		<ul class="clear-both flex flex-wrap gap-2">
			{#each facets.sizes as { id, count } (id)}
				{const checked = $derived(filters.sizes.includes(id))}
				<li>
					<label
						class={[
							'flex h-9 min-w-11 items-center justify-center gap-1 rounded-md border border-line px-2.5 text-sm transition-colors has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-pine',
							count || checked ? 'cursor-pointer hover:border-ink' : 'text-muted/50'
						]}
					>
						<input
							type="checkbox"
							class="sr-only"
							{checked}
							disabled={!count && !checked}
							onchange={() => onchange({ ...filters, sizes: toggle(filters.sizes, id) })}
						/>
						{#if checked}<Check size={14} aria-hidden="true" />{/if}
						{id}
					</label>
				</li>
			{/each}
		</ul>
	</fieldset>

	<fieldset class="pt-7">
		<legend class="float-left mb-4 w-full text-sm font-semibold">Price</legend>
		<div class="clear-both"><PriceRange bounds={facets.price} min={filters.min} max={filters.max} onchange={(min, max) => onchange({ ...filters, min, max })} /></div>
	</fieldset>
</div>
