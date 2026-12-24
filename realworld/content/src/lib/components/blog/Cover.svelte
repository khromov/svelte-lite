<script lang="ts">
	import type { Picture } from '@sveltejs/enhanced-img';

	const covers = import.meta.glob<Picture>('../../assets/covers/*.png', {
		query: { enhanced: true, w: '1600;1080;640;320' },
		import: 'default',
		eager: true
	});

	let { name, sizes, eager = false }: { name: string; sizes: string; eager?: boolean } = $props();

	const src = $derived(covers[`../../assets/covers/${name}.png`]);
</script>

<!-- a decoration: the title next to it says what the post is about -->
<enhanced:img
	class="cover"
	{src}
	{sizes}
	alt=""
	loading={eager ? 'eager' : 'lazy'}
	fetchpriority={eager ? 'high' : undefined}
/>

<style>
	.cover {
		width: 100%;
		border-radius: 10px;
	}
</style>
