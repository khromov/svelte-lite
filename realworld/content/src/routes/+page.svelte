<script lang="ts">
	import CallToAction from '#lib/components/landing/CallToAction.svelte';
	import DeliveryLog from '#lib/components/landing/DeliveryLog.svelte';
	import Hero from '#lib/components/landing/Hero.svelte';
	import Lifecycle from '#lib/components/landing/Lifecycle.svelte';
	import Logos from '#lib/components/landing/Logos.svelte';
	import SendExample from '#lib/components/landing/SendExample.svelte';
	import Testimonials from '#lib/components/landing/Testimonials.svelte';
	import Faq from '#lib/components/Faq.svelte';
	import Plans from '#lib/components/pricing/Plans.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { reveal } from '#lib/reveal.ts';
	import { site } from '#lib/site.ts';
</script>

<Seo
	schema={{
		'@type': 'Organization',
		name: site.name,
		url: site.url,
		description: site.description,
		email: site.email
	}}
/>

<Hero />
<Logos />
<Lifecycle />
<DeliveryLog />
<SendExample />
<Testimonials />

<section class="wrap pricing">
	<div class="reveal" {@attach reveal}>
		<h2>Pay for events, not for attempts</h2>
		<p class="lede">
			Retries, replays and test events are free on every plan, so an endpoint that is down does not
			cost you anything but patience.
		</p>
	</div>
	<Plans heading="h3" />
</section>

<Faq />
<CallToAction />

<style>
	.pricing {
		padding-top: var(--section);
	}

	.lede {
		margin-top: 1rem;
	}
</style>
