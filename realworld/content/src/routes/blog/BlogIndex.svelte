<script lang="ts">
	import PostList from '#lib/components/blog/PostList.svelte';
	import TagFilter from '#lib/components/blog/TagFilter.svelte';
	import type { PostSummary } from '#lib/server/posts.ts';

	let { posts, tags }: { posts: PostSummary[]; tags: string[] } = $props();
</script>

<section class="wrap">
	<header>
		<h1>Notes from the roadside</h1>
		<p class="lede">
			What we have learned about getting an event from one computer to another, mostly by getting it
			wrong first.
		</p>
	</header>
	<TagFilter {tags} />
	<PostList {posts} />
</section>

<style>
	section {
		display: grid;
		gap: 2.5rem;
		padding-block: clamp(3rem, 7vw, 5.5rem) var(--section);
	}

	.lede {
		margin-top: 1.25rem;
	}
</style>
