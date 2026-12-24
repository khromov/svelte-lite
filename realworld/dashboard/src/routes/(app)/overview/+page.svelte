<script lang="ts">
	import { goto } from '$app/navigation';
	import { navigating } from '$app/state';
	import ActivityList from '#lib/components/overview/activity-list.svelte';
	import AtRiskCard from '#lib/components/overview/at-risk-card.svelte';
	import DateRangePicker from '#lib/components/overview/date-range-picker.svelte';
	import IndustriesChart from '#lib/components/overview/industries-chart.svelte';
	import KpiCard from '#lib/components/overview/kpi-card.svelte';
	import MovementsChart from '#lib/components/overview/movements-chart.svelte';
	import RevenueChart from '#lib/components/overview/revenue-chart.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { formatDate } from '#lib/format.js';
	import type { DateRange } from '#lib/dates.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const setRange = ({ from, to }: DateRange) => goto(`/overview?from=${from}&to=${to}`, { reset: false });
	const loading = $derived(navigating.to?.route.id === '/(app)/overview');
</script>

<svelte:head><title>Overview · Cadence</title></svelte:head>

<PageHeader title="Overview" description="{formatDate(data.range.from)} – {formatDate(data.range.to)}, compared with the period before">
	<DateRangePicker range={data.range} onchange={setRange} />
</PageHeader>

<div class={['flex flex-col gap-4 transition-opacity', loading && 'opacity-60']} aria-busy={loading}>
	<section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key figures">
		{#each data.kpis as kpi (kpi.key)}
			<KpiCard {kpi} />
		{/each}
	</section>

	<div class="grid gap-4 xl:grid-cols-3">
		<RevenueChart class="xl:col-span-2" points={data.revenue} step={data.step} />
		<MovementsChart points={data.movements} step={data.step} />
	</div>

	<div class="grid gap-4 xl:grid-cols-3">
		<AtRiskCard class="xl:col-span-2" customers={data.atRisk} members={data.members} />
		<IndustriesChart industries={data.industries} />
	</div>

	<ActivityList activities={data.activities} />
</div>
