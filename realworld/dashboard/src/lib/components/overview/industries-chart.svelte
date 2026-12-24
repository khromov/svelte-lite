<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { formatCompactCurrency, formatPercent } from '#lib/format.js';

	let { industries }: { industries: Array<{ industry: string; mrr: number }> } = $props();

	const total = $derived(industries.reduce((sum, { mrr }) => sum + mrr, 0));
	const largest = $derived(Math.max(...industries.map(({ mrr }) => mrr)));
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>Revenue by industry</Card.Title>
		<Card.Description>Share of the {formatCompactCurrency(total)} per month of today</Card.Description>
	</Card.Header>
	<Card.Content>
		<ul class="grid gap-3.5">
			{#each industries as { industry, mrr } (industry)}
				<li class="grid gap-1.5">
					<div class="flex items-baseline justify-between gap-2 text-sm">
						<span>{industry}</span>
						<span class="tabular-nums">
							{formatCompactCurrency(mrr)}
							<span class="text-muted-foreground ml-1.5 inline-block w-11 text-right text-xs">{formatPercent((mrr / total) * 100)}</span>
						</span>
					</div>
					<Progress value={(mrr / largest) * 100} class="h-1.5" aria-label="{industry}, compared with the largest industry" />
				</li>
			{/each}
		</ul>
	</Card.Content>
</Card.Root>
