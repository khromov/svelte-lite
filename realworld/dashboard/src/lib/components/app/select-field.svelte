<script lang="ts" generics="T extends string">
	import * as Select from '#lib/components/ui/select/index.js';
	import type { ControlProps } from './form-field.svelte';

	let {
		value = $bindable(),
		options,
		placeholder = 'Pick one',
		control
	}: {
		value: T;
		options: Array<{ value: T; label: string }>;
		placeholder?: string;
		control: ControlProps;
	} = $props();

	const label = $derived(options.find((option) => option.value === value)?.label);
</script>

<Select.Root type="single" name={control.name} items={options} bind:value={() => value as string, (next) => (value = next as T)}>
	<Select.Trigger id={control.id} class="w-full" aria-invalid={control['aria-invalid']} aria-describedby={control['aria-describedby']}>
		{label ?? placeholder}
	</Select.Trigger>
	<Select.Content>
		{#each options as option (option.value)}
			<Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
		{/each}
	</Select.Content>
</Select.Root>
