<script lang="ts">
	import { setMode, userPrefersMode } from 'mode-watcher';
	import SettingsCard from '#lib/components/settings/settings-card.svelte';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';

	const uid = $props.id();
	const themes = [
		{ value: 'light', label: 'Light', halves: ['bg-white', 'bg-white'] },
		{ value: 'dark', label: 'Dark', halves: ['bg-neutral-900', 'bg-neutral-900'] },
		{ value: 'system', label: 'Like the device', halves: ['bg-white', 'bg-neutral-900'] }
	];
</script>

<SettingsCard title="Theme" description="Stays on this device.">
	<RadioGroup.Root
		bind:value={() => userPrefersMode.current, (value) => setMode(value as 'light' | 'dark' | 'system')}
		class="grid grid-cols-3 gap-4"
		aria-label="Theme"
	>
		{#each themes as theme (theme.value)}
			<label for="{uid}-{theme.value}" class="grid cursor-pointer gap-2 text-sm">
				<span class="has-checked:ring-primary group-has-data-checked:ring-primary ring-border flex aspect-16/10 overflow-hidden rounded-lg ring-1" aria-hidden="true">
					{#each theme.halves as half, i (i)}
						<span class={['flex flex-1 flex-col gap-1.5 p-3', half]}>
							<span class="h-1.5 w-3/4 rounded-full bg-neutral-400"></span>
							<span class="bg-chart-1 h-1.5 w-1/2 rounded-full"></span>
							<span class="h-1.5 w-2/3 rounded-full bg-neutral-400/60"></span>
						</span>
					{/each}
				</span>
				<span class="flex items-center gap-2"><RadioGroup.Item id="{uid}-{theme.value}" value={theme.value} />{theme.label}</span>
			</label>
		{/each}
	</RadioGroup.Root>
</SettingsCard>
