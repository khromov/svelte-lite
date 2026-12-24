<script lang="ts">
	import MemberAvatar from '#lib/components/app/member-avatar.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { formatDate, formatNumber } from '#lib/format.js';
	import type { Customer, Member } from '#lib/types.js';

	let { customer, owner }: { customer: Customer; owner?: Member } = $props();
</script>

<Card.Root>
	<Card.Header><Card.Title>Details</Card.Title></Card.Header>
	<Card.Content>
		<dl class="grid gap-3.5 text-sm [&_dt]:text-muted-foreground">
			<div class="grid gap-1.5">
				<div class="flex justify-between"><dt>Health</dt><dd class="font-medium tabular-nums">{customer.health} / 100</dd></div>
				<Progress value={customer.health} class="h-1.5" aria-label="Health" />
			</div>
			<div class="grid gap-1.5">
				<div class="flex justify-between">
					<dt>Seats</dt>
					<dd class="font-medium tabular-nums">{formatNumber(customer.seatsUsed)} / {formatNumber(customer.seats)}</dd>
				</div>
				<Progress value={(customer.seatsUsed / customer.seats) * 100} class="h-1.5" aria-label="Seats in use" />
			</div>
			<div class="flex justify-between gap-4 border-t pt-3.5">
				<dt>Owner</dt>
				<dd>{#if owner}<span class="flex items-center gap-2"><MemberAvatar member={owner} />{owner.name}</span>{:else}Nobody{/if}</dd>
			</div>
			<div class="flex justify-between gap-4"><dt>{customer.status === 'trial' ? 'Trial ends' : 'Renews'}</dt><dd>{formatDate(customer.renewsAt)}</dd></div>
			<div class="flex justify-between gap-4"><dt>Industry</dt><dd>{customer.industry}</dd></div>
			<div class="flex justify-between gap-4"><dt>Country</dt><dd>{customer.country}</dd></div>
			<div class="flex justify-between gap-4"><dt>Domain</dt><dd>{customer.domain}</dd></div>
			<div class="flex justify-between gap-4"><dt>Customer ID</dt><dd>{customer.id}</dd></div>
		</dl>
	</Card.Content>
</Card.Root>
