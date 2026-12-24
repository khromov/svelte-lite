<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<!-- a wide table scrolls by itself, and with the keyboard too -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="scroll" tabindex="0" role="region" aria-label="Table">
	<table>{@render children()}</table>
</div>

<style>
	.scroll {
		overflow-x: auto;
	}
</style>
