<script lang="ts">
	import HealthMeter from '#lib/components/app/health-meter.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatCurrency, formatRelative } from '#lib/format.js';
	import { PLANS } from '#lib/labels.js';
	import type { Customer, Member } from '#lib/types.js';

	let {
		customers,
		members,
		class: className
	}: {
		customers: Array<Pick<Customer, 'id' | 'name' | 'plan' | 'mrr' | 'health' | 'renewsAt' | 'ownerId'>>;
		members: Member[];
		class?: string;
	} = $props();
</script>

<Card.Root class={className}>
	<Card.Header>
		<Card.Title>Accounts at risk</Card.Title>
		<Card.Description>The largest customers with a health score under 60</Card.Description>
		<Card.Action><Button href="/customers" variant="outline" size="sm">All customers</Button></Card.Action>
	</Card.Header>
	<Card.Content>
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>Customer</Table.Head>
					<Table.Head>Plan</Table.Head>
					<Table.Head class="text-right">MRR</Table.Head>
					<Table.Head>Health</Table.Head>
					<Table.Head>Renews</Table.Head>
					<Table.Head>Owner</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each customers as customer (customer.id)}
					{const owner = $derived(members.find((member) => member.id === customer.ownerId))}
					<Table.Row>
						<Table.Cell><a href="/customers/{customer.id}" class="font-medium underline-offset-4 hover:underline">{customer.name}</a></Table.Cell>
						<Table.Cell>{PLANS[customer.plan].label}</Table.Cell>
						<Table.Cell class="text-right tabular-nums">{formatCurrency(customer.mrr)}</Table.Cell>
						<Table.Cell><HealthMeter value={customer.health} /></Table.Cell>
						<Table.Cell>{formatRelative(customer.renewsAt)}</Table.Cell>
						<Table.Cell>{owner?.name.split(' ')[0]}</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Content>
</Card.Root>
