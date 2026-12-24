<script lang="ts">
	import { plans } from '#lib/plans.ts';

	const STEPS = [
		10_000, 50_000, 200_000, 500_000, 1_000_000, 2_000_000, 5_000_000, 10_000_000, 20_000_000,
		50_000_000, 100_000_000
	];
	const [siding, main, trunk] = plans;
	const count = new Intl.NumberFormat('en-US');
	const money = new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency: 'USD',
		maximumFractionDigits: 0
	});

	const id = $props.id();
	let step = $state(6);

	const events = $derived(STEPS[step]);
	const plan = $derived(
		events <= siding.included ? siding : events < trunk.included ? main : trunk
	);
	const over = $derived(Math.max(0, events - plan.included));
	const cost = $derived(plan.price && plan.price.yearly + (over / 1_000_000) * plan.overage);
</script>

<div class="estimate">
	<div class="input">
		<label for="{id}-events">Events in a month</label>
		<output for="{id}-events" class="events">{count.format(events)}</output>
		<input
			id="{id}-events"
			type="range"
			min="0"
			max={STEPS.length - 1}
			bind:value={step}
			aria-valuetext="{count.format(events)} events"
		/>
	</div>
	<div class="result" aria-live="polite">
		<p>
			You would be on <b>{plan.name}</b>{#if cost !== null}
				{' '}for about <b>{money.format(cost)}</b> a month.{:else}, and the price depends on your
				traffic.{/if}
		</p>
		{#if over > 0}
			<p class="detail">
				{count.format(plan.included)} events are included. The other {count.format(over)} cost
				{money.format((over / 1_000_000) * plan.overage)}.
			</p>
		{/if}
	</div>
</div>

<style>
	.estimate {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 2rem clamp(2rem, 6vw, 5rem);
		align-items: center;
		padding: clamp(1.5rem, 4vw, 2.75rem);
		border-radius: 12px;
		background: var(--sunken);
	}

	label {
		display: block;
		color: var(--ink-soft);
		font-weight: 600;
	}

	.events {
		display: block;
		font-size: 2.25rem;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.02em;
		line-height: 1.2;
	}

	input {
		width: 100%;
		margin-top: 0.75rem;
		accent-color: var(--sign);
	}

	.result {
		min-height: 6.5rem;
		font-size: 1.25rem;
		line-height: 1.45;
	}

	.detail {
		margin-top: 0.5rem;
		color: var(--ink-soft);
		font-size: 1rem;
	}

	@media (max-width: 54rem) {
		.estimate {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
