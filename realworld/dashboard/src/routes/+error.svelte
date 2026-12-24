<script lang="ts">
	import { page } from '$app/state';
	import Logo from '#lib/components/app/logo.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
</script>

<svelte:head><title>{page.status} · Cadence</title></svelte:head>

<main class="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
	<Logo class="mb-4 size-9" />
	<p class="text-muted-foreground text-sm font-medium">Error {page.status}</p>
	<h1 class="text-2xl font-semibold text-balance">{page.error?.message}</h1>
	<Button href="/overview">Back to the overview</Button>
</main>
