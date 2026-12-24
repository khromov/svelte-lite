<script lang="ts">
	import { fade } from 'svelte/transition';
	import { navigating } from '$app/state';
</script>

{#if navigating.to}
	<!-- only when it takes longer than most -->
	<div class="fixed inset-x-0 top-0 z-60 h-0.5 overflow-hidden" in:fade={{ delay: 150, duration: 100 }} aria-hidden="true">
		<div class="h-full w-2/5 animate-progress bg-pine"></div>
	</div>
{/if}
