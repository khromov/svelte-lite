<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends HTMLInputAttributes {
		label: string;
		error?: string;
		hint?: string;
	}

	let { label, error, hint, class: className, value = $bindable(), ...rest }: Props = $props();

	const id = $props.id();
</script>

<div class={className}>
	<label for={id} class="mb-1.5 block text-sm font-medium">{label}</label>
	<input
		{id}
		class="field"
		bind:value
		aria-invalid={error ? 'true' : undefined}
		aria-describedby={error || hint ? `${id}-note` : undefined}
		{...rest}
	/>
	{#if error || hint}
		<p id="{id}-note" class={['mt-1.5 text-sm', error ? 'text-signal' : 'text-muted']}>{error ?? hint}</p>
	{/if}
</div>
