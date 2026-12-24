<script lang="ts" module>
	export interface ControlProps {
		id: string;
		name: string;
		'aria-invalid': true | undefined;
		'aria-describedby': string | undefined;
	}
</script>

<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import type { Snippet } from 'svelte';

	let {
		name,
		label,
		errors,
		description,
		class: className,
		children
	}: {
		name: string;
		label: string;
		errors?: string[];
		description?: string;
		class?: string;
		/** The control. It gets what ties it to the label and to the error */
		children: Snippet<[ControlProps]>;
	} = $props();

	const uid = $props.id();
	const id = $derived(`${uid}-${name}`);
	const invalid = $derived(!!errors?.length);
</script>

<Field.Field data-invalid={invalid || undefined} class={className}>
	<Field.Label for={id}>{label}</Field.Label>
	{@render children({
		id,
		name,
		'aria-invalid': invalid || undefined,
		'aria-describedby': invalid || description ? `${id}-hint` : undefined
	})}
	{#if invalid}
		<Field.Error id="{id}-hint">{errors?.[0]}</Field.Error>
	{:else if description}
		<Field.Description id="{id}-hint">{description}</Field.Description>
	{/if}
</Field.Field>
