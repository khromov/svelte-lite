<script lang="ts">
	import { parseDate } from '@internationalized/date';
	import CalendarIcon from '@lucide/svelte/icons/calendar';
	import CheckIcon from '@lucide/svelte/icons/check';
	import type { DateRange as CalendarRange } from 'bits-ui';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { RangeCalendar } from '#lib/components/ui/range-calendar/index.js';
	import { FIRST_DAY, RANGE_PRESETS, TODAY, daysBetween, presetRange, type DateRange } from '#lib/dates.js';
	import { formatDate } from '#lib/format.js';

	let { range, onchange }: { range: DateRange; onchange: (range: DateRange) => void } = $props();

	let open = $state(false);
	let draft = $state.raw<CalendarRange>({ start: undefined, end: undefined });

	const isPreset = (days: number) => {
		const preset = presetRange(days);
		return preset.from === range.from && preset.to === range.to;
	};
	const label = $derived(
		RANGE_PRESETS.find((preset) => isPreset(preset.days))?.label ?? `${formatDate(range.from)} – ${formatDate(range.to)}`
	);
	const complete = $derived(!!draft.start && !!draft.end && daysBetween(draft.start.toString(), draft.end.toString()) >= 1);

	function onOpenChange(next: boolean) {
		if (next) draft = { start: parseDate(range.from), end: parseDate(range.to) };
	}

	function apply(next: DateRange) {
		open = false;
		onchange(next);
	}
</script>

<Popover.Root bind:open {onOpenChange}>
	<Popover.Trigger class={buttonVariants({ variant: 'outline' })} aria-label="Date range: {label}">
		<CalendarIcon class="text-muted-foreground" />
		{label}
	</Popover.Trigger>
	<Popover.Content align="end" class="flex w-auto flex-col gap-0 p-0 sm:flex-row">
		<div class="flex flex-col gap-0.5 border-b p-2 sm:w-44 sm:border-r sm:border-b-0">
			{#each RANGE_PRESETS as preset (preset.id)}
				<Button
					variant="ghost"
					size="sm"
					class="justify-between font-normal"
					aria-pressed={isPreset(preset.days)}
					onclick={() => apply(presetRange(preset.days))}
				>
					{preset.label}
					{#if isPreset(preset.days)}<CheckIcon />{/if}
				</Button>
			{/each}
		</div>
		<div>
			<RangeCalendar
				bind:value={draft}
				numberOfMonths={2}
				weekStartsOn={1}
				minValue={parseDate(FIRST_DAY)}
				maxValue={parseDate(TODAY)}
			/>
			<div class="flex justify-end gap-2 border-t p-2">
				<Button variant="ghost" size="sm" onclick={() => (open = false)}>Cancel</Button>
				<Button size="sm" disabled={!complete} onclick={() => apply({ from: draft.start!.toString(), to: draft.end!.toString() })}>Apply</Button>
			</div>
		</div>
	</Popover.Content>
</Popover.Root>
