<script lang="ts">
	let { tags }: { tags: string[] } = $props();
</script>

<ul class="tag-list">
	{#each tags as tag (tag)}
		<li class="tag-default tag-pill tag-outline">{tag}</li>
	{/each}
</ul>
