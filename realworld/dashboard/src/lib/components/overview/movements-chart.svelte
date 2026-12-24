<script lang="ts">
	import { scaleBand } from 'd3-scale';
	import { BarChart } from 'layerchart';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import { formatDay, formatMonth } from '#lib/format.js';
	import type { MovementPoint } from '#lib/types.js';

	let { points, step }: { points: MovementPoint[]; step: number } = $props();

	const config = {
		joined: { label: 'New customers', color: 'var(--chart-1)' },
		lost: { label: 'Churned', color: 'var(--chart-2)' }
	} satisfies Chart.ChartConfig;

	const format = $derived(step === 30 ? formatMonth : formatDay);
	const data = $derived(points.map(({ date, joined, churned }) => ({ date, joined, lost: -churned })));
	const totals = $derived(points.reduce((sum, p) => ({ joined: sum.joined + p.joined, churned: sum.churned + p.churned }), { joined: 0, churned: 0 }));
	/** A label for every bar does not fit */
	const ticks = $derived(data.filter((_, i) => (data.length - 1 - i) % Math.ceil(data.length / 5) === 0).map((point) => point.date));
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>New and churned customers</Card.Title>
		<Card.Description>{totals.joined} joined and {totals.churned} left</Card.Description>
	</Card.Header>
	<Card.Content>
		<Chart.Container {config} class="aspect-auto h-72 w-full">
			<BarChart
				{data}
				x="date"
				xScale={scaleBand().padding(0.3)}
				series={[
					{ key: 'joined', label: config.joined.label, color: config.joined.color },
					{ key: 'lost', label: config.lost.label, color: config.lost.color }
				]}
				seriesLayout="stackDiverging"
				legend
				props={{
					bars: { stroke: 'none', rounded: 'edge', radius: 3 },
					highlight: { area: { class: 'fill-muted' } },
					xAxis: { ticks, format },
					yAxis: { format: (value: number) => String(Math.abs(value)) }
				}}
			>
				{#snippet tooltip()}
					<Chart.Tooltip labelFormatter={(value: string) => (step === 1 ? format(value) : step === 7 ? `Week of ${format(value)}` : format(value))}>
						{#snippet formatter({ name, value, item })}
							<span class="size-2.5 shrink-0 rounded-[2px]" style:background={item.color}></span>
							<span class="text-muted-foreground flex-1">{name}</span>
							<span class="font-medium tabular-nums">{Math.abs(Number(value))}</span>
						{/snippet}
					</Chart.Tooltip>
				{/snippet}
			</BarChart>
		</Chart.Container>
	</Card.Content>
</Card.Root>
