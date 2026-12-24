<script lang="ts">
	import ChartAreaIcon from '@lucide/svelte/icons/chart-area';
	import Table2Icon from '@lucide/svelte/icons/table-2';
	import { scaleUtc } from 'd3-scale';
	import { AreaChart } from 'layerchart';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import { toDate } from '#lib/dates.js';
	import { formatCompactCurrency, formatCurrency, formatDate, formatDay, formatMonth } from '#lib/format.js';
	import { PLANS, keysOf } from '#lib/labels.js';
	import type { RevenuePoint } from '#lib/types.js';

	let { points, step, class: className }: { points: RevenuePoint[]; step: number; class?: string } = $props();

	let view = $state('chart');

	const config = {
		starter: { label: PLANS.starter.label, color: 'var(--chart-1)' },
		growth: { label: PLANS.growth.label, color: 'var(--chart-2)' },
		scale: { label: PLANS.scale.label, color: 'var(--chart-3)' },
		enterprise: { label: PLANS.enterprise.label, color: 'var(--chart-4)' }
	} satisfies Chart.ChartConfig;

	const plans = keysOf(PLANS);
	const data = $derived(points.map((point) => ({ ...point, date: toDate(point.date) })));
	const series = plans.map((key) => ({ key, label: config[key].label, color: config[key].color }));
</script>

<Card.Root class={className}>
	<Card.Header>
		<Card.Title>Recurring revenue by plan</Card.Title>
		<Card.Description>At the end of each {step === 1 ? 'day' : step === 7 ? 'week' : 'month'}</Card.Description>
		<Card.Action>
			<ToggleGroup.Root type="single" variant="outline" size="sm" bind:value={() => view, (value) => (view = value || view)} aria-label="Show as">
				<ToggleGroup.Item value="chart" aria-label="Chart"><ChartAreaIcon /></ToggleGroup.Item>
				<ToggleGroup.Item value="table" aria-label="Table"><Table2Icon /></ToggleGroup.Item>
			</ToggleGroup.Root>
		</Card.Action>
	</Card.Header>
	<Card.Content>
		{#if view === 'chart'}
			<Chart.Container {config} class="aspect-auto h-72 w-full">
				<AreaChart
					{data}
					x="date"
					xScale={scaleUtc()}
					{series}
					seriesLayout="stack"
					legend
					props={{
						area: { fillOpacity: 0.28, line: { strokeWidth: 2 } },
						xAxis: { format: (value: Date) => (step === 30 ? formatMonth(value) : formatDay(value)), tickSpacing: 90 },
						yAxis: { format: formatCompactCurrency }
					}}
				>
					{#snippet tooltip()}
						<Chart.Tooltip labelFormatter={(value: Date) => formatDate(value)}>
							{#snippet formatter({ name, value, item })}
								<span class="size-2.5 shrink-0 rounded-[2px]" style:background={item.color}></span>
								<span class="text-muted-foreground flex-1">{name}</span>
								<span class="font-medium tabular-nums">{formatCurrency(Number(value))}</span>
							{/snippet}
						</Chart.Tooltip>
					{/snippet}
				</AreaChart>
			</Chart.Container>
		{:else}
			<div class="h-72 overflow-y-auto">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>Date</Table.Head>
							{#each plans as plan (plan)}<Table.Head class="text-right">{PLANS[plan].label}</Table.Head>{/each}
							<Table.Head class="text-right">Total</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each points.toReversed() as point (point.date)}
							<Table.Row>
								<Table.Cell>{formatDate(point.date)}</Table.Cell>
								{#each plans as plan (plan)}
									<Table.Cell class="text-right tabular-nums">{formatCurrency(point[plan])}</Table.Cell>
								{/each}
								<Table.Cell class="text-right font-medium tabular-nums">
									{formatCurrency(plans.reduce((sum, plan) => sum + point[plan], 0))}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
		{/if}
	</Card.Content>
</Card.Root>
