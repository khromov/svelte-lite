<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';

	let { trail }: { trail: Array<{ href?: string; label: string }> } = $props();
</script>

<nav aria-label="Breadcrumb">
	<ol class="flex flex-wrap items-center gap-1.5 text-sm text-muted">
		{#each trail as { href, label }, i (label)}
			<li class="flex items-center gap-1.5">
				{#if i > 0}<ChevronRight size={14} aria-hidden="true" />{/if}
				{#if href}
					<a {href} class="hover:text-ink hover:underline">{label}</a>
				{:else}
					<span aria-current="page" class="text-ink">{label}</span>
				{/if}
			</li>
		{/each}
	</ol>
</nav>
