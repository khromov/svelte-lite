<script lang="ts">
	import ArrowDownRightIcon from '@lucide/svelte/icons/arrow-down-right';
	import ArrowUpRightIcon from '@lucide/svelte/icons/arrow-up-right';
	import { LineChart } from 'layerchart';
	import * as Card from '#lib/components/ui/card/index.js';
	import { formatCurrency, formatNumber, formatPercent } from '#lib/format.js';
	import type { Kpi } from '#lib/types.js';

	let { kpi }: { kpi: Kpi } = $props();

	const value = $derived(
		kpi.format === 'currency' ? formatCurrency(kpi.value) : kpi.format === 'percent' ? formatPercent(kpi.value) : formatNumber(kpi.value)
	);
	const flat = $derived(Math.abs(kpi.change) < 0.05);
	const good = $derived(kpi.change > 0 === kpi.higherIsBetter);
	const change = $derived(`${Math.abs(kpi.change).toFixed(1)}${kpi.format === 'percent' ? ' pts' : '%'}`);
	const trend = $derived(kpi.trend.map((y, x) => ({ x, y })));
	const domain = $derived.by(() => {
		const [min, max] = [Math.min(...kpi.trend), Math.max(...kpi.trend)];
		const padding = (max - min) * 0.1 || 1;
		return [min - padding, max + padding];
	});
</script>

<Card.Root size="sm" class="gap-3">
	<Card.Header>
		<Card.Description>{kpi.label}</Card.Description>
	</Card.Header>
	<Card.Content class="flex flex-row items-end justify-between gap-3">
		<div>
			<p class="text-2xl font-semibold tracking-tight">{value}</p>
			<p class="mt-1 flex items-center gap-1 text-xs font-medium">
				{#if flat}
					<span class="text-muted-foreground">No change</span>
				{:else}
					<span class={['flex items-center gap-0.5', good ? 'text-success' : 'text-destructive']}>
						{#if kpi.change > 0}<ArrowUpRightIcon class="size-3.5" />{:else}<ArrowDownRightIcon class="size-3.5" />{/if}
						<span class="sr-only">{kpi.change > 0 ? 'Up' : 'Down'}</span>
						{change}
					</span>
				{/if}
			</p>
		</div>
		<div class="h-10 w-20 shrink-0" aria-hidden="true">
			<LineChart
				data={trend}
				x="x"
				y="y"
				yDomain={domain}
				yNice={false}
				axis={false}
				grid={false}
				rule={false}
				tooltipContext={false}
				padding={2}
				series={[{ key: 'y', color: 'var(--chart-1)' }]}
				props={{ spline: { strokeWidth: 1.75 } }}
			/>
		</div>
	</Card.Content>
</Card.Root>
