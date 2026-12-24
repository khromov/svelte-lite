<script lang="ts">
	import Send from '#lib/content/snippets/send.md';
	import { reveal } from '#lib/reveal.ts';
	import '#lib/styles/prose.css';
</script>

<section class="wrap">
	<div class="reveal" {@attach reveal}>
		<h2>One call, in the language you have</h2>
		<p class="lede">
			There are SDKs for eight languages, and all of them are thin. If yours is missing, it is one
			POST with a JSON body.
		</p>
	</div>
	<div class="code"><Send /></div>
</section>

<style>
	section {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: 2rem clamp(2rem, 6vw, 6rem);
		align-items: start;
		padding-top: var(--section);
	}

	.lede {
		margin-top: 1.25rem;
	}

	.code :global(.tabs) {
		margin-block: 0;
	}

	@media (max-width: 60rem) {
		section {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
