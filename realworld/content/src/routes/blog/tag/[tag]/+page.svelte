<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import BlogIndex from '../../BlogIndex.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Seo title="Posts about {data.tag}" description="What we have written about {data.tag}." />
<BlogIndex posts={data.posts} tags={data.tags} />
