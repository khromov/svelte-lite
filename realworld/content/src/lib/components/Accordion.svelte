<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { slide } from 'svelte/transition';

	let { items }: { items: Array<{ question: string; answer: string }> } = $props();

	const id = $props.id();
	let open = $state<number | null>(0);
</script>

<div class="accordion">
	{#each items as { question, answer }, index (question)}
		{const expanded = $derived(open === index)}
		<div class="item">
			<h3>
				<button
					type="button"
					id="{id}-{index}"
					aria-expanded={expanded}
					aria-controls="{id}-{index}-answer"
					onclick={() => (open = expanded ? null : index)}
				>
					{question}
					<span class={['chevron', { expanded }]}><ChevronDown /></span>
				</button>
			</h3>
			{#if expanded}
				<div
					id="{id}-{index}-answer"
					role="region"
					aria-labelledby="{id}-{index}"
					transition:slide={{ duration: 220 }}
				>
					<p>{answer}</p>
				</div>
			{/if}
		</div>
	{/each}
</div>

<style>
	.item {
		border-top: 1px solid var(--rule);
	}

	.item:last-child {
		border-bottom: 1px solid var(--rule);
	}

	button {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1.5rem;
		width: 100%;
		padding: 1.25rem 0 1.125rem;
		border: 0;
		background: none;
		font-size: 1.1875rem;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 1.3;
		text-align: start;
	}

	.chevron {
		flex: none;
		color: var(--ink-soft);
		transition: rotate 0.2s;
	}

	.expanded {
		rotate: 180deg;
	}

	p {
		max-width: 40rem;
		padding-bottom: 1.5rem;
		color: var(--ink-soft);
	}
</style>
