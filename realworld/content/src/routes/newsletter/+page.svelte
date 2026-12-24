<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	// where the form in the footer leads without JavaScript
	let { form }: PageProps = $props();
</script>

<Seo title="Newsletter" description="One email a month: what we built and what broke." />

<section class="wrap">
	<h1>The newsletter</h1>
	<p class="lede">
		{form?.message ?? 'One email a month: what we built and what broke. Sign up below.'}
	</p>
</section>

<style>
	section {
		padding-block: clamp(3rem, 7vw, 5.5rem) var(--section);
	}

	.lede {
		margin-top: 1.25rem;
	}
</style>
