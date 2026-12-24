<script lang="ts">
	import Newsletter from '#lib/components/layout/Newsletter.svelte';
	import Seo from '#lib/components/ui/Seo.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<Seo title="Newsletter" description="New products and repair tips, once a month." />

<div class="shell max-w-xl pt-14">
	<h1 class="mb-6 text-3xl">Newsletter</h1>
	<!-- where the form in the footer ends up without JavaScript -->
	{#if form?.message}<p class="mb-6 rounded-md bg-pine-soft px-4 py-3 text-pine" role="status">{form.message}</p>{/if}
	<Newsletter />
</div>
