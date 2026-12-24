<script lang="ts">
	import { money } from '#lib/format.ts';

	interface Props {
		/** What there is, in euros */
		bounds: { min: number; max: number };
		min: number | null;
		max: number | null;
		onchange: (min: number | null, max: number | null) => void;
	}

	let { bounds, min, max, onchange }: Props = $props();

	const STEP = 10;

	// follow the URL, until one of the handles is moved
	let low = $derived(min ?? bounds.min);
	let high = $derived(max ?? bounds.max);

	const percent = (value: number) => ((value - bounds.min) / (bounds.max - bounds.min)) * 100;

	function commit() {
		onchange(low > bounds.min ? low : null, high < bounds.max ? high : null);
	}

	const range =
		'pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-ink [&::-webkit-slider-thumb]:bg-white [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-ink [&::-moz-range-thumb]:bg-white';
</script>

<div class="relative h-5">
	<div class="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line"></div>
	<div class="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-ink" style:left="{percent(low)}%" style:right="{100 - percent(high)}%"></div>
	<input
		type="range"
		class={range}
		aria-label="Lowest price"
		aria-valuetext={money(low * 100)}
		min={bounds.min}
		max={bounds.max}
		step={STEP}
		bind:value={() => low, (value) => (low = Math.min(value, high - STEP))}
		onchange={commit}
	/>
	<input
		type="range"
		class={range}
		aria-label="Highest price"
		aria-valuetext={money(high * 100)}
		min={bounds.min}
		max={bounds.max}
		step={STEP}
		bind:value={() => high, (value) => (high = Math.max(value, low + STEP))}
		onchange={commit}
	/>
</div>
<p class="mt-3 flex justify-between text-sm text-muted tabular-nums"><span>{money(low * 100)}</span><span>{money(high * 100)}</span></p>
