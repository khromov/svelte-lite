<script lang="ts">
	import { resolve } from '$app/paths';
	import Button from '../Button.svelte';
</script>

<section class="wrap">
	<div>
		<h2>Send the first one today</h2>
		<p class="lede">
			Install the command line tool, point it at an endpoint and watch an event arrive. It takes
			about five minutes, and no card.
		</p>
	</div>
	<div class="actions">
		<Button href={resolve('docs/quickstart')}>Open the quickstart</Button>
		<Button href={resolve('contact')} variant="quiet">Talk to an engineer</Button>
	</div>
</section>

<style>
	section {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 2rem;
		margin-block: var(--section);
		padding-top: 2.5rem;
		border-top: 5px solid var(--amber);
	}

	.lede {
		margin-top: 0.875rem;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
</style>
