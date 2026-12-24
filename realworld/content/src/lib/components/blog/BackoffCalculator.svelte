<script lang="ts">
	let { attempts = 8 }: { attempts?: number } = $props();

	const id = $props.id();

	let base = $state(5);
	let factor = $state(3);
	let count = $derived(attempts);
	let jitter = $state(true);

	const delays = $derived(Array.from({ length: count - 1 }, (_, n) => base * factor ** n));
	const total = $derived(delays.reduce((sum, delay) => sum + delay, 0));
	// on a scale of the logarithm, or the last one would be all there is to see
	const longest = $derived(Math.log(delays.at(-1)! + 1));

	function duration(seconds: number) {
		const units = [
			['d', 86_400],
			['h', 3600],
			['min', 60],
			['s', 1]
		] as const;
		const at = units.findIndex(([, size]) => seconds >= size);
		if (at === -1) return '0 s';
		const [unit, size] = units[at];
		const whole = Math.floor(seconds / size);
		const next = units[at + 1];
		const rest = next ? Math.floor((seconds % size) / next[1]) : 0;
		return `${whole} ${unit}${rest ? ` ${rest} ${next[0]}` : ''}`;
	}
</script>

<div class="calculator" role="group" aria-label="Backoff calculator">
	<div class="inputs">
		<label for="{id}-base">First delay <output>{base} s</output></label>
		<input id="{id}-base" type="range" min="1" max="60" bind:value={base} />

		<label for="{id}-factor">Factor <output>× {factor}</output></label>
		<input id="{id}-factor" type="range" min="1.5" max="5" step="0.5" bind:value={factor} />

		<label for="{id}-count">Attempts <output>{count}</output></label>
		<input id="{id}-count" type="range" min="3" max="12" bind:value={count} />

		<label class="check"><input type="checkbox" bind:checked={jitter} /> Full jitter</label>
	</div>

	<ol>
		{#each delays as delay, index (index)}
			<li>
				<span class="n">{index + 2}</span>
				<span
					class={['bar', { jitter }]}
					style:width="{(Math.log(delay + 1) / longest) * 100}%"
				></span>
				<span class="delay">{jitter ? `0 to ${duration(delay)}` : duration(delay)}</span>
			</li>
		{/each}
	</ol>

	<p>
		{jitter ? 'Gives up at the latest after' : 'Gives up after'} <b>{duration(total)}</b>.
	</p>
</div>

<style>
	.calculator {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
		gap: 1.5rem 2.5rem;
		margin-block: 2rem;
		padding: 1.5rem;
		border: 1px solid var(--rule);
		border-top: 5px solid var(--amber);
		border-radius: 0 0 var(--radius) var(--radius);
		background: var(--surface);
		font-size: 0.9375rem;
	}

	.inputs {
		display: grid;
		align-content: start;
	}

	label {
		display: flex;
		justify-content: space-between;
		font-weight: 600;
	}

	output {
		font-variant-numeric: tabular-nums;
	}

	input[type='range'] {
		width: 100%;
		margin-bottom: 0.875rem;
		accent-color: var(--sign);
	}

	.check {
		justify-content: start;
		gap: 0.5rem;
	}

	.check input {
		accent-color: var(--sign);
	}

	ol {
		display: grid;
		align-content: start;
		gap: 0.375rem;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		grid-template-columns: 1.25rem minmax(0, 1fr) 7.5rem;
		align-items: center;
		gap: 0.625rem;
		margin: 0;
		font-variant-numeric: tabular-nums;
	}

	.n {
		color: var(--ink-soft);
		text-align: end;
	}

	.bar {
		height: 0.875rem;
		border-radius: 2px;
		background: var(--sign);
		transition: width 0.2s;
	}

	.jitter {
		background: linear-gradient(90deg, color-mix(in srgb, var(--sign) 25%, transparent), var(--sign));
	}

	p {
		grid-column: 1 / -1;
	}

	@media (max-width: 40rem) {
		.calculator {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
