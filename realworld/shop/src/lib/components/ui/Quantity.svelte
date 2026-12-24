<script lang="ts">
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';

	interface Props {
		value: number;
		max: number;
		label?: string;
		size?: 'sm' | 'md';
		onchange?: (value: number) => void;
	}

	let { value = $bindable(), max, label = 'Quantity', size = 'md', onchange }: Props = $props();

	const button = $derived([
		'flex items-center justify-center transition-colors hover:bg-mist disabled:opacity-30 disabled:hover:bg-transparent',
		size === 'sm' ? 'size-8' : 'h-12 w-11'
	]);

	function set(next: number) {
		value = Math.max(1, Math.min(max, next));
		onchange?.(value);
	}
</script>

<div class="inline-flex items-center rounded-md border border-line" role="group" aria-label={label}>
	<button type="button" class={button} aria-label="Decrease quantity" disabled={value <= 1} onclick={() => set(value - 1)}>
		<Minus size={15} />
	</button>
	<output class={['text-center text-sm font-semibold tabular-nums', size === 'sm' ? 'w-6' : 'w-8']}>{value}</output>
	<button type="button" class={button} aria-label="Increase quantity" disabled={value >= max} onclick={() => set(value + 1)}>
		<Plus size={15} />
	</button>
</div>
