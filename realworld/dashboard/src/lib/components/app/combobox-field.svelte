<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import { tick } from 'svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Command from '#lib/components/ui/command/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { cn } from '#lib/utils.js';
	import type { ControlProps } from './form-field.svelte';

	let {
		value = $bindable(),
		options,
		placeholder = 'Pick one',
		control
	}: {
		value: string;
		options: Array<{ value: string; label: string }>;
		placeholder?: string;
		control: ControlProps;
	} = $props();

	let open = $state(false);
	let trigger = $state<HTMLElement | null>(null);
	const label = $derived(options.find((option) => option.value === value)?.label);

	function select(next: string) {
		value = next;
		open = false;
		tick().then(() => trigger?.focus());
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger
		bind:ref={trigger}
		id={control.id}
		role="combobox"
		class={cn(buttonVariants({ variant: 'outline' }), 'w-full justify-between font-normal')}
		aria-invalid={control['aria-invalid']}
		aria-describedby={control['aria-describedby']}
	>
		<span class={['truncate', !label && 'text-muted-foreground']}>{label ?? placeholder}</span>
		<ChevronsUpDownIcon class="text-muted-foreground" />
	</Popover.Trigger>
	<Popover.Content class="w-(--bits-popover-anchor-width) min-w-56 p-0" align="start">
		<Command.Root {value}>
			<Command.Input placeholder="Search…" />
			<Command.List class="max-h-60">
				<Command.Empty>Nothing found.</Command.Empty>
				<Command.Group>
					{#each options as option (option.value)}
						<Command.Item value={option.value} keywords={[option.label]} onSelect={() => select(option.value)}>
							<CheckIcon class={[option.value !== value && 'opacity-0']} />
							{option.label}
						</Command.Item>
					{/each}
				</Command.Group>
			</Command.List>
		</Command.Root>
	</Popover.Content>
</Popover.Root>
<input type="hidden" name={control.name} {value} />
