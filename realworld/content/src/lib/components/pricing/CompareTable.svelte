<script lang="ts">
	import { comparison, plans } from '#lib/plans.ts';
	import Check from '@lucide/svelte/icons/check';
	import Minus from '@lucide/svelte/icons/minus';

	// on a phone there is room for one plan, on anything wider all of them are shown
	let chosen = $state<string>(plans[1].id);
</script>

<label class="choose">
	Plan
	<select bind:value={chosen}>
		{#each plans as { id, name } (id)}
			<option value={id}>{name}</option>
		{/each}
	</select>
</label>

<table>
	<caption class="visually-hidden">What is in each plan</caption>
	<thead>
		<tr>
			<td></td>
			{#each plans as { id, name } (id)}
				<th scope="col" class={{ chosen: id === chosen }}>{name}</th>
			{/each}
		</tr>
	</thead>
	{#each comparison as { title, rows } (title)}
		<tbody>
			<tr class="group"><th colspan={plans.length + 1} scope="rowgroup">{title}</th></tr>
			{#each rows as { label, note, cells } (label)}
				<tr>
					<th scope="row">
						{label}
						{#if note}<small>{note}</small>{/if}
					</th>
					{#each cells as cell, index (index)}
						<td class={{ chosen: plans[index].id === chosen }}>
							{#if cell === true}
								<Check size={20} strokeWidth={2.75} color="var(--ok)" aria-label="Yes" />
							{:else if cell === false}
								<Minus size={20} color="var(--ink-soft)" aria-label="No" />
							{:else}
								{cell}
							{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	{/each}
</table>

<style>
	.choose {
		display: none;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}

	th,
	td {
		padding: 0.875rem 1rem 0.75rem 0;
		border-bottom: 1px solid var(--rule);
		font-size: 1rem;
		line-height: 1.4;
		text-align: start;
		vertical-align: top;
	}

	thead :is(th, td) {
		position: sticky;
		top: var(--header);
		z-index: 1;
		border-bottom: 4px solid var(--sign);
		background: var(--paper);
		font-size: 1.1875rem;
		font-weight: 800;
	}

	th[scope='row'] {
		font-weight: 500;
	}

	.group th {
		padding-top: 2.25rem;
		font-size: 1.1875rem;
		font-weight: 800;
	}

	small {
		display: block;
		color: var(--ink-soft);
		font-size: 0.9375rem;
	}

	@media (max-width: 54rem) {
		.choose {
			display: flex;
			align-items: center;
			gap: 0.75rem;
			margin-bottom: 1rem;
			font-weight: 700;
		}

		select {
			flex: 1;
			padding: 0.625rem 0.75rem;
			border: 2px solid var(--rule);
			border-radius: var(--radius);
			background: var(--surface);
		}

		thead th:not(.chosen),
		tbody td:not(.chosen) {
			display: none;
		}
	}
</style>
