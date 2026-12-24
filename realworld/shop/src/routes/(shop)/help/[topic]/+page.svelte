<script lang="ts">
	import Accordion from '#lib/components/ui/Accordion.svelte';
	import Breadcrumbs from '#lib/components/ui/Breadcrumbs.svelte';
	import Seo from '#lib/components/ui/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Seo title={data.topic.title} description={data.topic.intro} />

<div class="shell max-w-3xl pt-6">
	<Breadcrumbs trail={[{ href: '/', label: 'Home' }, { label: data.topic.title }]} />
	<h1 class="mt-8 text-3xl sm:text-4xl">{data.topic.title}</h1>
	<p class="mt-3 mb-8 text-lg text-muted">{data.topic.intro}</p>
	<div class="border-t border-line">
		{#each data.topic.sections as { title, text }, i (title)}
			<Accordion {title} open={i === 0}><p class="text-base">{text}</p></Accordion>
		{/each}
	</div>
</div>
