<script lang="ts">
	import Editor from '../Editor.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Edit “{data.article.title}” — Conduit</title>
</svelte:head>

<Editor article={data.article} values={form?.values} errors={form?.errors} />
