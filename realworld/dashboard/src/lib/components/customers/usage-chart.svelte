<script lang="ts">
	import { scaleUtc } from 'd3-scale';
	import { AreaChart } from 'layerchart';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import { toDate } from '#lib/dates.js';
	import { formatDate, formatDay, formatNumber } from '#lib/format.js';
	import type { IsoDate } from '#lib/types.js';

	let { usage, seats }: { usage: Array<{ date: IsoDate; active: number }>; seats: number } = $props();

	const config = { active: { label: 'Active people', color: 'var(--chart-1)' } } satisfies Chart.ChartConfig;

	const data = $derived(usage.map((point) => ({ ...point, date: toDate(point.date) })));
	const latest = $derived(usage[usage.length - 1].active);
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>Active people per week</Card.Title>
		<Card.Description>{formatNumber(latest)} of {formatNumber(seats)} seats in use last week</Card.Description>
	</Card.Header>
	<Card.Content>
		<Chart.Container {config} class="aspect-auto h-60 w-full">
			<AreaChart
				{data}
				x="date"
				xScale={scaleUtc()}
				yDomain={[0, seats]}
				series={[{ key: 'active', label: config.active.label, color: config.active.color }]}
				annotations={[{ type: 'line', y: seats, label: `${formatNumber(seats)} seats`, labelPlacement: 'top-right', labelYOffset: 4, props: { line: { style: 'stroke: var(--muted-foreground); stroke-dasharray: 6 4' } } }]}
				padding={{ top: 20, left: 36, bottom: 20, right: 8 }}
				props={{
					area: { fillOpacity: 0.12, line: { strokeWidth: 2 } },
					xAxis: { format: (value: Date) => formatDay(value), tickSpacing: 90 },
					yAxis: { format: formatNumber, ticks: 4 }
				}}
			>
				{#snippet tooltip()}
					<Chart.Tooltip labelFormatter={(value: Date) => `Week of ${formatDate(value)}`} />
				{/snippet}
			</AreaChart>
		</Chart.Container>
	</Card.Content>
</Card.Root>
