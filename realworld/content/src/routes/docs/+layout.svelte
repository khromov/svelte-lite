<script lang="ts">
	import DocsNav from '#lib/components/docs/DocsNav.svelte';
	import SearchDialog from '#lib/components/docs/SearchDialog.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<div class="wrap docs">
	<div class="side">
		<div class="sticky">
			<SearchDialog />
			<DocsNav />
		</div>
	</div>
	{@render children()}
</div>

<style>
	.docs {
		display: grid;
		grid-template-columns: 15rem minmax(0, 1fr);
		gap: clamp(2rem, 5vw, 4.5rem);
		padding-block: 2.5rem var(--section);
	}

	.sticky {
		position: sticky;
		top: calc(var(--header) + 2.5rem);
		display: grid;
		gap: 2rem;
	}

	@media (max-width: 54rem) {
		.docs {
			grid-template-columns: minmax(0, 1fr);
			padding-top: 1.5rem;
		}

		.sticky {
			position: static;
			gap: 0.75rem;
		}
	}
</style>
