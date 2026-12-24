<script lang="ts">
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';

	let { value }: { value: number } = $props();

	const level = $derived(value >= 75 ? 'Healthy' : value >= 55 ? 'Needs attention' : 'At risk');
	const color = $derived(value >= 75 ? 'bg-chart-3' : value >= 55 ? 'bg-chart-4' : 'bg-destructive');
</script>

<Tooltip.Root>
	<Tooltip.Trigger class="flex items-center gap-2 rounded-sm" aria-label="Health {value} of 100: {level}">
		<span class="bg-muted h-1.5 w-12 overflow-hidden rounded-full">
			<span class={['block h-full rounded-full', color]} style:width="{value}%"></span>
		</span>
		<span class="w-5 text-right text-sm tabular-nums">{value}</span>
	</Tooltip.Trigger>
	<Tooltip.Content>{level}</Tooltip.Content>
</Tooltip.Root>
