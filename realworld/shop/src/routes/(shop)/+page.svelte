<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Leaf from '@lucide/svelte/icons/leaf';
	import Truck from '@lucide/svelte/icons/truck';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import Wrench from '@lucide/svelte/icons/wrench';
	import ProductRow from '#lib/components/product/ProductRow.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Seo from '#lib/components/ui/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const tabs = [
		{ id: 'bestsellers', label: 'Bestsellers' },
		{ id: 'newest', label: 'New in' }
	] as const;
	let tab = $state<(typeof tabs)[number]['id']>('bestsellers');

	const promises = [
		{ icon: Truck, title: 'Free from €150', text: 'Sent the same day from Lillehammer' },
		{ icon: Undo2, title: '60 days to return', text: 'Wear it at home first, take your time' },
		{ icon: Wrench, title: 'Repairs for life', text: 'Zips, seams and holes, at our cost' },
		{ icon: Leaf, title: 'PFAS-free since 2019', text: 'Every shell, every bag, every finish' }
	];
</script>

<Seo title="Clothing for the hours outside" description="Jackets, knitwear and bags from Lillehammer, made to be repaired. Free delivery from €150 and 60 days to return." />

<section class="relative isolate flex min-h-[30rem] items-end overflow-hidden bg-ink text-white lg:min-h-[36rem]">
	<img
		src="/images/hero-2000.webp"
		srcset="/images/hero-960.webp 960w, /images/hero-2000.webp 2000w"
		sizes="100vw"
		alt=""
		width="2000"
		height="1100"
		fetchpriority="high"
		class="absolute inset-0 -z-10 size-full object-cover object-bottom"
	/>
	<div class="absolute inset-0 -z-10 bg-linear-to-t from-ink/75 via-ink/15 to-transparent"></div>
	<div class="shell pb-14 lg:pb-20">
		<h1 class="max-w-2xl text-4xl leading-[1.05] sm:text-6xl">Stay out until it gets dark. It gets dark early.</h1>
		<p class="mt-5 max-w-lg text-lg text-white/90">The winter collection: shells, down and heavy wool for days with four hours of light.</p>
		<div class="mt-8 flex flex-wrap gap-3">
			<Button href="/shop/jackets" variant="light" size="lg">Shop jackets</Button>
			<Button href="/shop/knitwear" variant="outline" size="lg">Shop knitwear</Button>
		</div>
	</div>
</section>

<section class="shell pt-16" aria-labelledby="categories-title">
	<h2 id="categories-title" class="text-2xl">Shop by category</h2>
	<ul class="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
		{#each data.tiles as { slug, name, image } (slug)}
			<li>
				<a href="/shop/{slug}" class="group block">
					<div class="overflow-hidden rounded-lg bg-mist">
						<img
							src="{image}-400.webp"
							alt=""
							width="400"
							height="500"
							loading="lazy"
							class="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-104"
						/>
					</div>
					<span class="mt-3 flex items-center justify-between font-semibold">
						{name}
						<ArrowRight size={18} class="text-muted transition-transform group-hover:translate-x-1" aria-hidden="true" />
					</span>
				</a>
			</li>
		{/each}
	</ul>
</section>

<section class="shell pt-20" aria-label="Featured products">
	<div class="mb-7 flex flex-wrap items-end justify-between gap-4">
		<div role="tablist" class="flex gap-6">
			{#each tabs as { id, label } (id)}
				<button
					type="button"
					role="tab"
					id="tab-{id}"
					aria-selected={tab === id}
					aria-controls="featured"
					class="border-b-2 border-transparent pb-1 text-2xl font-bold tracking-tight text-muted transition-colors hover:text-ink aria-selected:border-pine aria-selected:text-ink"
					onclick={() => (tab = id)}>{label}</button
				>
			{/each}
		</div>
		<a href={tab === 'newest' ? '/shop?sort=newest' : '/shop'} class="text-sm font-semibold underline underline-offset-4 hover:text-pine">See all products</a>
	</div>
	<div id="featured" role="tabpanel" aria-labelledby="tab-{tab}"><ProductRow products={data[tab]} /></div>
</section>

<section class="mt-24 bg-mist">
	<div class="shell grid items-center gap-10 py-16 lg:grid-cols-2 lg:gap-16">
		<img
			src="/images/workshop-800.webp"
			srcset="/images/workshop-800.webp 800w, /images/workshop-1600.webp 1600w"
			sizes="(min-width: 1024px) 45vw, 100vw"
			alt="Morning fog between the hills around Lillehammer"
			width="1600"
			height="1000"
			loading="lazy"
			class="rounded-lg"
		/>
		<div class="max-w-lg">
			<h2 class="text-3xl sm:text-4xl">The greenest jacket is the one you have</h2>
			<p class="mt-5 leading-relaxed text-muted">
				Last year our workshop put 6,214 garments back into use. If yours has a broken zip or a hole from the campfire, send it in. We pay for the
				postage in both directions, and we will not try to sell you a new one.
			</p>
			<Button href="/help/repairs" variant="secondary" class="mt-7">How repairs work</Button>
		</div>
	</div>
</section>

<ul class="shell grid gap-8 pt-16 sm:grid-cols-2 lg:grid-cols-4">
	{#each promises as { icon: Icon, title, text } (title)}
		<li class="flex gap-4">
			<Icon size={24} strokeWidth={1.6} class="shrink-0 text-pine" aria-hidden="true" />
			<div>
				<h3 class="text-base tracking-normal">{title}</h3>
				<p class="mt-0.5 text-sm text-muted">{text}</p>
			</div>
		</li>
	{/each}
</ul>
