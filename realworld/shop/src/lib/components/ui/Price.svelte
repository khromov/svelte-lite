<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { money } from '#lib/format.ts';

	interface Props {
		price: number;
		compareAt?: number | null;
		from?: boolean;
		class?: ClassValue;
	}

	let { price, compareAt = null, from = false, class: className }: Props = $props();
</script>

<span class={className}>
	{#if from}<span class="font-normal text-muted">from</span>{/if}
	{#if compareAt}
		<span class="sr-only">Now</span>
		<span class="text-signal">{money(price)}</span>
		<span class="sr-only">, was</span>
		<s class="ml-1 font-normal text-muted">{money(compareAt)}</s>
	{:else}
		{money(price)}
	{/if}
</span>
