<script lang="ts">
	import Faq from '#lib/components/Faq.svelte';
	import CallToAction from '#lib/components/landing/CallToAction.svelte';
	import CompareTable from '#lib/components/pricing/CompareTable.svelte';
	import Plans from '#lib/components/pricing/Plans.svelte';
	import VolumeEstimate from '#lib/components/pricing/VolumeEstimate.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { faq } from '#lib/faq.ts';
</script>

<Seo
	title="Pricing"
	description="Free up to 50,000 events a month, $75 for two million, and volume pricing from there. Retries and replays do not count."
	schema={{
		'@type': 'FAQPage',
		mainEntity: faq.map(({ question, answer }) => ({
			'@type': 'Question',
			name: question,
			acceptedAnswer: { '@type': 'Answer', text: answer }
		}))
	}}
/>

<section class="wrap top">
	<h1>Pay for events, not for attempts</h1>
	<p class="lede">
		One event is one call to our API. Where it goes, and how often we have to knock, is our problem.
	</p>
	<Plans />
</section>

<section class="wrap block">
	<h2>What it comes to</h2>
	<VolumeEstimate />
</section>

<section class="wrap block">
	<h2>Plan by plan</h2>
	<CompareTable />
</section>

<Faq />
<CallToAction />

<style>
	.top {
		padding-top: clamp(3rem, 7vw, 5.5rem);
	}

	.lede {
		margin-top: 1.25rem;
	}

	.block {
		display: grid;
		gap: 2rem;
		padding-top: var(--section);
	}
</style>
