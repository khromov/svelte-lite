<script lang="ts">
	const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
	/** Columns of the week that a shift covers: [first, length] */
	const rows: Array<{ name: string; shifts: Array<{ at: [number, number]; label: string; tone: 'light' | 'mid' | 'open' }> }> = [
		{ name: 'Front desk', shifts: [{ at: [1, 2], label: 'Ines · 07–15', tone: 'light' }, { at: [3, 3], label: 'Otis · 07–15', tone: 'mid' }] },
		{ name: 'Kitchen', shifts: [{ at: [1, 3], label: 'Kaia · 10–18', tone: 'mid' }, { at: [4, 1], label: 'Open', tone: 'open' }, { at: [5, 1], label: 'Kaia', tone: 'mid' }] },
		{ name: 'Night', shifts: [{ at: [1, 1], label: 'Leon', tone: 'light' }, { at: [2, 3], label: 'Rosa · 22–06', tone: 'light' }, { at: [5, 1], label: 'Open', tone: 'open' }] },
		{ name: 'Delivery', shifts: [{ at: [2, 4], label: 'Sami · 08–16', tone: 'mid' }] }
	];
	const tones = {
		light: 'bg-white text-[#0e3d7e]',
		mid: 'bg-[#6aabf1] text-[#0b1c30]',
		open: 'border border-dashed border-white/50 text-white/80'
	};
</script>

<div class="rounded-xl bg-white/6 p-5 ring-1 ring-white/12">
	<div class="grid grid-cols-[5.5rem_repeat(5,1fr)] gap-x-2 text-xs text-white/60">
		<span></span>
		{#each days as day (day)}<span>{day}</span>{/each}
	</div>
	{#each rows as row (row.name)}
		<div class="mt-3 grid grid-cols-[5.5rem_repeat(5,1fr)] items-center gap-x-2 border-t border-white/10 pt-3 text-xs">
			<span class="font-medium">{row.name}</span>
			<div class="col-span-5 grid grid-cols-5 gap-2">
				{#each row.shifts as shift (shift.at[0])}
					<span class={['truncate rounded-md px-2.5 py-2 font-medium', tones[shift.tone]]} style:grid-column="{shift.at[0]} / span {shift.at[1]}">
						{shift.label}
					</span>
				{/each}
			</div>
		</div>
	{/each}
</div>
