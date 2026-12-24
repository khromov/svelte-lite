<script lang="ts">
	import type { PageProps } from './$types';
	import Editor from './Editor.svelte';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>New Article — Conduit</title>
</svelte:head>

<Editor values={form?.values} errors={form?.errors} />
