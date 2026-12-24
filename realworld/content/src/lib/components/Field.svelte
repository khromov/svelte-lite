<script lang="ts">
	import type { Snippet } from 'svelte';

	/** What ties the control to its label, its hint and its error */
	interface Attributes {
		id: string;
		class: string;
		'aria-invalid': 'true' | undefined;
		'aria-describedby': string | undefined;
	}

	interface Props {
		label: string;
		optional?: boolean;
		hint?: string;
		error?: string;
		control: Snippet<[Attributes]>;
	}

	let { label, optional = false, hint, error, control }: Props = $props();

	const id = $props.id();
</script>

<div class="field">
	<label for={id}>{label}{#if optional}<small>(optional)</small>{/if}</label>
	{@render control({
		id,
		class: 'control',
		'aria-invalid': error ? 'true' : undefined,
		'aria-describedby': error || hint ? `${id}-note` : undefined
	})}
	{#if error || hint}
		<p id="{id}-note" class={{ error }}>{error ?? hint}</p>
	{/if}
</div>

<style>
	.field {
		display: grid;
		gap: 0.375rem;
		width: 100%;
	}

	label {
		font-weight: 700;
	}

	small {
		margin-inline-start: 0.375rem;
		color: var(--ink-soft);
		font-weight: 500;
	}

	.field :global(.control) {
		width: 100%;
		padding: 0.6875rem 0.875rem 0.5625rem;
		border: 2px solid var(--rule);
		border-radius: var(--radius);
		background: var(--paper);
	}

	.field :global(.control:focus) {
		border-color: var(--sign);
	}

	.field :global(.control[aria-invalid]) {
		border-color: var(--stop);
	}

	.field :global(textarea) {
		resize: vertical;
	}

	p {
		color: var(--ink-soft);
		font-size: 0.9375rem;
	}

	.error {
		color: var(--stop);
		font-weight: 600;
	}
</style>
