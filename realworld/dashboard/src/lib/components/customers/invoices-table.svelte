<script lang="ts">
	import StatusBadge from '#lib/components/app/status-badge.svelte';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatCurrency, formatDate } from '#lib/format.js';
	import type { Invoice } from '#lib/types.js';

	let { invoices }: { invoices: Invoice[] } = $props();
</script>

<div class="overflow-hidden rounded-lg border">
	<Table.Root>
		<Table.Header class="bg-muted/50">
			<Table.Row>
				<Table.Head class="pl-4">Invoice</Table.Head>
				<Table.Head>Date</Table.Head>
				<Table.Head>Due</Table.Head>
				<Table.Head>Status</Table.Head>
				<Table.Head class="pr-4 text-right">Amount</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each invoices as invoice (invoice.id)}
				<Table.Row>
					<Table.Cell class="pl-4 font-medium">{invoice.id}</Table.Cell>
					<Table.Cell>{formatDate(invoice.date)}</Table.Cell>
					<Table.Cell>{formatDate(invoice.dueDate)}</Table.Cell>
					<Table.Cell><StatusBadge status={invoice.status} /></Table.Cell>
					<Table.Cell class="pr-4 text-right tabular-nums">{formatCurrency(invoice.amount)}</Table.Cell>
				</Table.Row>
			{:else}
				<Table.Row><Table.Cell colspan={5} class="text-muted-foreground h-24 text-center">There are no invoices before the trial ends.</Table.Cell></Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>
