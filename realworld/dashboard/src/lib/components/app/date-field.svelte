<script lang="ts">
	import { parseDate } from '@internationalized/date';
	import CalendarIcon from '@lucide/svelte/icons/calendar';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import { Calendar } from '#lib/components/ui/calendar/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { formatDate } from '#lib/format.js';
	import type { IsoDate } from '#lib/types.js';
	import { cn } from '#lib/utils.js';
	import type { ControlProps } from './form-field.svelte';

	let { value = $bindable(), min, control }: { value: IsoDate; min?: IsoDate; control: ControlProps } = $props();

	let open = $state(false);
</script>

<Popover.Root bind:open>
	<Popover.Trigger
		id={control.id}
		class={cn(buttonVariants({ variant: 'outline' }), 'w-full justify-start font-normal')}
		aria-invalid={control['aria-invalid']}
		aria-describedby={control['aria-describedby']}
	>
		<CalendarIcon class="text-muted-foreground" />
		{value ? formatDate(value) : 'Pick a date'}
	</Popover.Trigger>
	<Popover.Content align="start" class="w-auto p-0">
		<Calendar
			type="single"
			weekStartsOn={1}
			captionLayout="dropdown"
			minValue={min ? parseDate(min) : undefined}
			value={value ? parseDate(value) : undefined}
			onValueChange={(date) => {
				if (date) value = date.toString();
				open = false;
			}}
		/>
	</Popover.Content>
</Popover.Root>
<input type="hidden" name={control.name} {value} />
