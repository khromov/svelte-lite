<script lang="ts">
	import Ruler from '@lucide/svelte/icons/ruler';
	import Modal from '#lib/components/ui/Modal.svelte';

	let open = $state(false);
	let unit = $state<'cm' | 'in'>('cm');

	const rows = [
		{ size: 'XS', chest: [84, 88], waist: [70, 74], sleeve: 80 },
		{ size: 'S', chest: [89, 95], waist: [75, 81], sleeve: 82 },
		{ size: 'M', chest: [96, 102], waist: [82, 88], sleeve: 84 },
		{ size: 'L', chest: [103, 109], waist: [89, 96], sleeve: 86 },
		{ size: 'XL', chest: [110, 118], waist: [97, 105], sleeve: 88 },
		{ size: 'XXL', chest: [119, 128], waist: [106, 115], sleeve: 90 }
	];

	const show = (...values: number[]) => values.map((value) => (unit === 'cm' ? value : Math.round(value / 2.54))).join('–');
</script>

<button type="button" class="inline-flex items-center gap-1.5 text-sm text-muted underline underline-offset-4 hover:text-ink" onclick={() => (open = true)}>
	<Ruler size={15} aria-hidden="true" /> Size guide
</button>

<Modal bind:open title="Size guide">
	<p class="text-sm text-muted">Measure over a thin layer, with the tape snug but not tight. Between two sizes? Take the larger one if you wear a knit underneath.</p>
	<fieldset class="my-5 inline-flex rounded-md bg-mist p-1 text-sm">
		<legend class="sr-only">Unit</legend>
		{#each ['cm', 'in'] as const as option (option)}
			<label class="cursor-pointer rounded px-4 py-1.5 font-medium has-checked:bg-white has-checked:shadow-sm">
				<input type="radio" class="sr-only" bind:group={unit} value={option} />
				{option}
			</label>
		{/each}
	</fieldset>
	<table class="w-full text-left text-sm tabular-nums">
		<thead class="text-muted">
			<tr class="border-b border-line"><th class="py-2 font-medium">Size</th><th class="font-medium">Chest</th><th class="font-medium">Waist</th><th class="font-medium">Sleeve</th></tr>
		</thead>
		<tbody>
			{#each rows as { size, chest, waist, sleeve } (size)}
				<tr class="border-b border-line"><th scope="row" class="py-2.5">{size}</th><td>{show(...chest)}</td><td>{show(...waist)}</td><td>{show(sleeve)}</td></tr>
			{/each}
		</tbody>
	</table>
</Modal>
