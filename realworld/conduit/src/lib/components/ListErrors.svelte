<script lang="ts">
	import type { Errors } from '#lib/types.ts';

	let { errors }: { errors?: Errors } = $props();
</script>

{#if errors}
	<div role="alert">
		<ul class="error-messages">
			{#each Object.entries(errors) as [field, messages] (field)}
				{#each messages as message (message)}
					<li>{field} {message}</li>
				{/each}
			{/each}
		</ul>
	</div>
{/if}
