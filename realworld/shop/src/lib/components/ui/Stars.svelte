<script lang="ts">
	import Star from '@lucide/svelte/icons/star';

	let { rating, size = 16 }: { rating: number; size?: number } = $props();
</script>

<span class="inline-flex" role="img" aria-label="{rating} out of 5 stars">
	{#each { length: 5 }, i}
		<Star {size} class={i < Math.round(rating) ? 'fill-star text-star' : 'fill-line text-line'} />
	{/each}
</span>
