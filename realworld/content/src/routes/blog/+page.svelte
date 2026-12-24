<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import BlogIndex from './BlogIndex.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Seo
	title="Blog"
	description="What we have learned about webhooks, queues and retries, from the people who build Wayside."
/>
<BlogIndex posts={data.posts} tags={data.tags} />
