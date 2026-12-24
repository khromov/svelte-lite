<script lang="ts">
	import { resolve } from '$app/paths';
	import { faq } from '#lib/faq.ts';
	import Accordion from './Accordion.svelte';
</script>

<section class="wrap">
	<div>
		<h2>Before you ask</h2>
		<p>
			Something else? <a href={resolve('contact')}>Write to us</a>, and an engineer answers.
		</p>
	</div>
	<Accordion items={faq} />
</section>

<style>
	section {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: 2rem clamp(2rem, 6vw, 6rem);
		padding-top: var(--section);
	}

	p {
		margin-top: 1rem;
		color: var(--ink-soft);
	}

	@media (max-width: 54rem) {
		section {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
