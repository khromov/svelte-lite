<script lang="ts">
	import { resolve } from '$app/paths';
	import { plans, type Period } from '#lib/plans.ts';
	import Check from '@lucide/svelte/icons/check';
	import { fly } from 'svelte/transition';
	import Button from '../Button.svelte';
	import BillingToggle from './BillingToggle.svelte';

	let { heading = 'h2' }: { heading?: 'h2' | 'h3' } = $props();

	let period = $state<Period>('yearly');
</script>

<div class="toggle"><BillingToggle bind:period /></div>

<div class="plans">
	{#each plans as { id, name, summary, price, features, cta } (id)}
		<section class={['plan', id]} aria-labelledby="plan-{id}">
			<svelte:element this={heading} class="name" id="plan-{id}">{name}</svelte:element>
			<p class="summary">{summary}</p>
			<p class="price">
				{#if price === null}
					<b>Let’s talk</b>
				{:else if price[period] === 0}
					<b>Free</b> for good
				{:else}
					{#key period}
						<b in:fly={{ y: 12, duration: 200 }}>${price[period]}</b>
					{/key}
					a month{period === 'yearly' ? `, $${price.yearly * 12} once a year` : ''}
				{/if}
			</p>
			<Button
				href="{resolve('contact')}?topic={cta.topic}"
				variant={id === 'main' ? 'amber' : 'quiet'}>{cta.label}</Button
			>
			<ul>
				{#each features as feature (feature)}
					<li><Check size={18} strokeWidth={2.75} />{feature}</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.toggle {
		margin-block: 2rem 1.75rem;
	}

	/* the plan in the middle is the sign, the ones beside it are the shoulders */
	.plans {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr) minmax(0, 1fr);
	}

	.plan {
		display: grid;
		align-content: start;
		padding: 2rem 1.75rem;
		border: 1px solid var(--rule);
		background: var(--surface);
	}

	.plan:not(.main) {
		margin-block: 1.75rem;
	}

	.siding {
		border-inline-end: 0;
		border-radius: 12px 0 0 12px;
	}

	.trunk {
		border-inline-start: 0;
		border-radius: 0 12px 12px 0;
	}

	.main {
		position: relative;
		padding: 2.75rem 2.25rem;
		border: 4px solid var(--on-sign);
		border-radius: var(--radius-sign);
		outline: 6px solid var(--sign);
		outline-offset: -1px;
		background: var(--sign);
		color: var(--on-sign);
	}

	.name {
		font-size: 1.625rem;
		font-weight: 800;
	}

	.summary {
		margin-top: 0.5rem;
		color: var(--ink-soft);
		font-size: 1rem;
		line-height: 1.45;
	}

	.main .summary,
	.main .price {
		color: var(--on-sign-soft);
	}

	.price {
		min-height: 3.75rem;
		margin-block: 1.5rem;
		color: var(--ink-soft);
		font-size: 1rem;
	}

	.price b {
		display: inline-block;
		color: var(--ink);
		font-size: 2.5rem;
		font-weight: 800;
		letter-spacing: -0.03em;
		line-height: 1.1;
	}

	.main .price b {
		color: var(--on-sign);
		font-size: 3.5rem;
	}

	ul {
		display: grid;
		gap: 0.625rem;
		margin-top: 1.75rem;
		padding: 0;
		font-size: 1rem;
		line-height: 1.4;
		list-style: none;
	}

	li {
		display: grid;
		grid-template-columns: 1.125rem 1fr;
		gap: 0.625rem;
	}

	li :global(svg) {
		color: var(--ok);
	}

	.main li :global(svg) {
		color: var(--amber);
	}

	@media (max-width: 60rem) {
		.plans {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.5rem;
		}

		.plan:not(.main) {
			margin-block: 0;
			border: 1px solid var(--rule);
			border-radius: 12px;
		}
	}
</style>
