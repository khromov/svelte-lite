<script lang="ts">
	import type { Category } from '#lib/types.ts';
	import Logo from './Logo.svelte';
	import Newsletter from './Newsletter.svelte';

	let { categories }: { categories: Array<Pick<Category, 'slug' | 'name'>> } = $props();

	const columns = $derived([
		{ title: 'Shop', links: categories.map(({ slug, name }) => ({ href: `/shop/${slug}`, label: name })) },
		{
			title: 'Help',
			links: [
				{ href: '/help/shipping', label: 'Shipping and returns' },
				{ href: '/help/repairs', label: 'Repairs' },
				{ href: '/help/sizes', label: 'Finding your size' }
			]
		},
		{
			title: 'Tind',
			links: [
				{ href: '/about', label: 'About us' },
				{ href: '/about#materials', label: 'Materials' },
				{ href: '/about#stores', label: 'Stores' }
			]
		}
	]);
</script>

<footer class="mt-24 border-t border-line bg-mist">
	<div class="shell grid gap-10 py-14 md:grid-cols-[1.4fr_2fr]">
		<div class="max-w-sm">
			<Logo />
			<p class="mt-4 mb-6 text-sm text-muted">Clothing for the hours outside, made to be repaired. From Lillehammer since 1994.</p>
			<Newsletter />
		</div>
		<div class="grid grid-cols-2 gap-8 sm:grid-cols-3">
			{#each columns as { title, links } (title)}
				<nav aria-label={title}>
					<h2 class="mb-4 text-sm tracking-normal">{title}</h2>
					<ul class="space-y-2.5 text-sm text-muted">
						{#each links as { href, label } (href)}
							<li><a {href} class="hover:text-ink hover:underline">{label}</a></li>
						{/each}
					</ul>
				</nav>
			{/each}
		</div>
	</div>
	<div class="shell flex flex-wrap justify-between gap-4 border-t border-line py-6 text-xs text-muted">
		<p>© 2026 Tind AS, Storgata 48, 2609 Lillehammer, Norway</p>
		<p>Prices in euros, including VAT</p>
	</div>
</footer>
