<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import StatusBadge from '#lib/components/app/status-badge.svelte';
	import ContactsList from '#lib/components/customers/contacts-list.svelte';
	import CustomerFacts from '#lib/components/customers/customer-facts.svelte';
	import DeleteDialog from '#lib/components/customers/delete-dialog.svelte';
	import EditCustomerDialog from '#lib/components/customers/edit-customer-dialog.svelte';
	import InvoicesTable from '#lib/components/customers/invoices-table.svelte';
	import NotesPanel from '#lib/components/customers/notes-panel.svelte';
	import UsageChart from '#lib/components/customers/usage-chart.svelte';
	import ActivityList from '#lib/components/overview/activity-list.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { formatDate, formatCurrency } from '#lib/format.js';
	import { PLANS } from '#lib/labels.js';
	import type { CustomerRow } from '#lib/components/customers/table.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const customer = $derived(data.customer);
	const owner = $derived(data.members.find((member) => member.id === customer.ownerId));

	let editing = $state(false);
	let deleting = $state.raw<CustomerRow[]>([]);

	const tabs = $derived([
		{ value: 'overview', label: 'Overview' },
		{ value: 'invoices', label: 'Invoices', count: data.invoices.length },
		{ value: 'contacts', label: 'Contacts', count: customer.contacts.length },
		{ value: 'notes', label: 'Notes', count: data.notes.length }
	]);
	const tab = $derived(tabs.find(({ value }) => value === page.url.searchParams.get('tab'))?.value ?? 'overview');
	const setTab = (value: string) =>
		goto(value === 'overview' ? page.url.pathname : `?tab=${value}`, { replace: true, reset: false });
</script>

<svelte:head><title>{customer.name} · Cadence</title></svelte:head>

<div class="flex flex-wrap items-start justify-between gap-4">
	<div class="min-w-0">
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
			<h1 class="text-xl font-semibold tracking-tight">{customer.name}</h1>
			<StatusBadge status={customer.status} />
		</div>
		<p class="text-muted-foreground mt-1 text-sm">
			{PLANS[customer.plan].label}{customer.mrr ? `, ${formatCurrency(customer.mrr)} per month` : ''} · customer since {formatDate(customer.createdAt)}
		</p>
	</div>
	<div class="flex items-center gap-2">
		<Button variant="outline" onclick={() => (editing = true)}><PencilIcon />Edit</Button>
		<DropdownMenu.Root>
			<DropdownMenu.Trigger class={buttonVariants({ variant: 'outline', size: 'icon' })} aria-label="More actions"><EllipsisIcon /></DropdownMenu.Trigger>
			<DropdownMenu.Content align="end">
				<DropdownMenu.Item>
					{#snippet child({ props })}
						<a href="/customers/export?id={customer.id}" download="{customer.id}.csv" {...props}><ExternalLinkIcon />Export as CSV</a>
					{/snippet}
				</DropdownMenu.Item>
				<DropdownMenu.Separator />
				<DropdownMenu.Item variant="destructive" onSelect={() => (deleting = [customer])}><Trash2Icon />Delete…</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>
</div>

<Tabs.Root bind:value={() => tab, setTab} class="gap-4">
	<Tabs.List variant="line">
		{#each tabs as { value, label, count } (value)}
			<Tabs.Trigger {value}>
				{label}
				{#if count !== undefined}<span class="text-muted-foreground text-xs tabular-nums">{count}</span>{/if}
			</Tabs.Trigger>
		{/each}
	</Tabs.List>

	<Tabs.Content value="overview" class="grid items-start gap-4 lg:grid-cols-3">
		<div class="grid gap-4 lg:col-span-2">
			<UsageChart usage={data.usage} seats={customer.seats} />
			<ActivityList activities={data.activity} title="Activity" />
		</div>
		<CustomerFacts {customer} {owner} />
	</Tabs.Content>
	<Tabs.Content value="invoices"><InvoicesTable invoices={data.invoices} /></Tabs.Content>
	<Tabs.Content value="contacts"><ContactsList contacts={customer.contacts} /></Tabs.Content>
	<Tabs.Content value="notes"><NotesPanel notes={data.notes} members={data.members} error={form && 'noteError' in form ? form.noteError : undefined} /></Tabs.Content>
</Tabs.Root>

{#key customer.id}
	<EditCustomerDialog bind:open={editing} data={data.form} members={data.members} />
{/key}
<DeleteDialog bind:customers={deleting} ondeleted={() => goto('/customers')} />
