<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import CustomersTable from '#lib/components/customers/customers-table.svelte';
	import NewCustomerDialog from '#lib/components/customers/new-customer-dialog.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatCurrency } from '#lib/format.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const paying = $derived(data.customers.filter((customer) => customer.mrr > 0));
	const mrr = $derived(paying.reduce((sum, customer) => sum + customer.mrr, 0));

	/** In the URL, so that the command palette can link to it */
	const creating = $derived(page.url.searchParams.has('new'));
	const setCreating = (open: boolean) => goto(open ? '/customers?new' : '/customers', { replace: true, reset: false });
</script>

<svelte:head><title>Customers · Cadence</title></svelte:head>

<PageHeader title="Customers" description="{paying.length} paying customers, {formatCurrency(mrr)} per month">
	<Button variant="outline" href="/customers/export" download="customers.csv"><DownloadIcon />Export</Button>
	<Button onclick={() => setCreating(true)}><PlusIcon />New customer</Button>
</PageHeader>

<CustomersTable customers={data.customers} members={data.members} />

<NewCustomerDialog bind:open={() => creating, setCreating} data={data.form} members={data.members} />
