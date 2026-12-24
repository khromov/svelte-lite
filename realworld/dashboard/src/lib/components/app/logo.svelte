<script lang="ts">
	import { cn } from '#lib/utils.js';

	let { class: className }: { class?: string } = $props();
</script>

<svg viewBox="0 0 32 32" class={cn('size-8 shrink-0', className)} aria-hidden="true">
	<rect width="32" height="32" rx="8" class="fill-[#1b64be]" />
	<path d="M8 20.5V15m5.3 9V9m5.4 13v-9M24 18.5v-4" stroke="#fff" stroke-width="2.8" stroke-linecap="round" fill="none" />
</svg>
