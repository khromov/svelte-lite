<script lang="ts">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ChevronUpIcon from '@lucide/svelte/icons/chevron-up';
	import EqualIcon from '@lucide/svelte/icons/equal';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import { PRIORITIES } from '#lib/labels.js';
	import type { Priority } from '#lib/types.js';

	let { priority, compact = false }: { priority: Priority; /** Only the icon */ compact?: boolean } = $props();

	const icons = { low: ChevronDownIcon, medium: EqualIcon, high: ChevronUpIcon, urgent: TriangleAlertIcon };
	const colors = { low: 'text-muted-foreground', medium: 'text-muted-foreground', high: 'text-warning', urgent: 'text-destructive' };
	const Icon = $derived(icons[priority]);
</script>

<span class={['inline-flex items-center gap-1', colors[priority]]} title={compact ? `${PRIORITIES[priority]} priority` : undefined}>
	<Icon class="size-3.5" /><span class={compact ? 'sr-only' : undefined}>{PRIORITIES[priority]}</span>
</span>
