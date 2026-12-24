<script lang="ts">
	import ArmchairIcon from '@lucide/svelte/icons/armchair';
	import BanknoteIcon from '@lucide/svelte/icons/banknote';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import TrendingDownIcon from '@lucide/svelte/icons/trending-down';
	import TrendingUpIcon from '@lucide/svelte/icons/trending-up';
	import * as Card from '#lib/components/ui/card/index.js';
	import { formatRelative } from '#lib/format.js';
	import type { Activity } from '#lib/types.js';

	let { activities, title = 'Latest activity' }: { activities: Activity[]; title?: string } = $props();

	const icons = {
		signup: SparklesIcon,
		upgrade: TrendingUpIcon,
		downgrade: TrendingDownIcon,
		payment: BanknoteIcon,
		payment_failed: CircleAlertIcon,
		note: StickyNoteIcon,
		churn: LogOutIcon,
		seats: ArmchairIcon
	};
</script>

<Card.Root>
	<Card.Header><Card.Title>{title}</Card.Title></Card.Header>
	<Card.Content>
		<ol class="grid">
			{#each activities as activity (activity.id)}
				{const Icon = $derived(icons[activity.kind])}
				<li class="flex items-center gap-3 border-b py-2.5 first:pt-0 last:border-0 last:pb-0">
					<span class="bg-muted text-muted-foreground grid size-8 shrink-0 place-items-center rounded-md"><Icon class="size-4" /></span>
					<p class="min-w-0 flex-1 text-sm">
						<a href="/customers/{activity.customerId}" class="font-medium underline-offset-4 hover:underline">{activity.customerName}</a>
						{activity.text}
					</p>
					<time datetime={activity.date} class="text-muted-foreground shrink-0 text-xs">{formatRelative(activity.date)}</time>
				</li>
			{:else}
				<li class="text-muted-foreground text-sm">Nothing has happened here lately.</li>
			{/each}
		</ol>
	</Card.Content>
</Card.Root>
