<script lang="ts">
	import type { Period } from '#lib/plans.ts';

	let { period = $bindable() }: { period: Period } = $props();

	const options: Array<{ value: Period; label: string; note?: string }> = [
		{ value: 'monthly', label: 'Monthly' },
		{ value: 'yearly', label: 'Yearly', note: 'two months free' }
	];
</script>

<fieldset>
	<legend class="visually-hidden">How to pay</legend>
	{#each options as { value, label, note } (value)}
		<label class={{ chosen: period === value }}>
			<input type="radio" name="period" {value} bind:group={period} />
			{label}
			{#if note}<small>{note}</small>{/if}
		</label>
	{/each}
</fieldset>

<style>
	fieldset {
		display: inline-flex;
		min-width: 0;
		padding: 0.25rem;
		border: 2px solid var(--rule);
		border-radius: calc(var(--radius) + 4px);
		background: var(--surface);
	}

	label {
		position: relative;
		padding: 0.5625rem 1rem 0.4375rem;
		border-radius: var(--radius);
		font-weight: 700;
		line-height: 1.3;
		cursor: pointer;
	}

	.chosen {
		background: var(--sign);
		color: var(--on-sign);
	}

	label:has(:focus-visible) {
		outline: 3px solid var(--amber);
		outline-offset: 2px;
	}

	input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: inherit;
	}

	small {
		margin-inline-start: 0.25rem;
		font-size: 0.875rem;
		font-weight: 500;
		opacity: 0.85;
	}
</style>
