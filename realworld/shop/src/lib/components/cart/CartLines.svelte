<script lang="ts">
	import { flip } from 'svelte/animate';
	import { slide } from 'svelte/transition';
	import { getCart } from '#lib/cart.svelte.ts';
	import CartRow from './CartRow.svelte';

	const cart = getCart();
</script>

<ul class="divide-y divide-line" aria-label="Products in your cart">
	{#each cart.lines as line (line.sku)}
		<li animate:flip={{ duration: 220 }} transition:slide={{ duration: 220 }}><CartRow {line} /></li>
	{/each}
</ul>
