<script lang="ts">
	import type { HTMLSelectAttributes } from 'svelte/elements';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';

	interface Props extends HTMLSelectAttributes {
		label: string;
		error?: string;
		options: Array<{ value: string; label: string }>;
	}

	let { label, error, options, class: className, value = $bindable(), ...rest }: Props = $props();

	const id = $props.id();
</script>

<div class={className}>
	<label for={id} class="mb-1.5 block text-sm font-medium">{label}</label>
	<div class="relative">
		<select {id} class="field appearance-none pr-10" bind:value aria-invalid={error ? 'true' : undefined} {...rest}>
			{#each options as option (option.value)}
				<option value={option.value}>{option.label}</option>
			{/each}
		</select>
		<ChevronDown size={16} class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" aria-hidden="true" />
	</div>
	{#if error}<p class="mt-1.5 text-sm text-signal">{error}</p>{/if}
</div>
