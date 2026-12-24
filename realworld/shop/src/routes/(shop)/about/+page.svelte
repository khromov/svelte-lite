<script lang="ts">
	import Seo from '#lib/components/ui/Seo.svelte';

	const stores = [
		{ city: 'Lillehammer', address: 'Storgata 48', hours: 'Mon–Sat 10:00–18:00' },
		{ city: 'Oslo', address: 'Markveien 35', hours: 'Mon–Sat 10:00–19:00' },
		{ city: 'Gothenburg', address: 'Magasinsgatan 12', hours: 'Mon–Sat 10:00–18:30' }
	];
</script>

<Seo title="About us" description="A clothing company from Lillehammer that would rather repair your jacket than sell you a new one." image="/images/workshop-800.webp" />

<img src="/images/workshop-1600.webp" alt="Morning fog between the hills around Lillehammer" width="1600" height="1000" class="h-80 w-full object-cover sm:h-112" />

<div class="shell max-w-3xl pt-14 [&_p]:leading-relaxed">
	<h1 class="text-4xl sm:text-5xl">Fourteen people and a very long winter</h1>
	<p class="mt-6 text-lg text-muted">
		Tind began in 1994 with one fleece jacket, sewn for a friend who guided in Rondane and kept burning holes in his. We still make that jacket. We
		still repair his, too.
	</p>
	<p class="mt-5">
		We are not looking to grow much. We make about forty products, change a few of them each year, and stop making the ones that come back to the workshop
		too often. Everything is designed on Storgata, tested on the hill behind it, and made by five factories that we have worked with for at least ten years.
	</p>

	<h2 id="materials" class="mt-14 scroll-mt-24 text-2xl">Materials</h2>
	<p class="mt-4">
		Wool comes from farms in Norway and Shetland, down from a slaughterhouse in Poland that sends us its audit reports. Synthetics are recycled, because
		new ones do not perform any better. No product has contained PFAS since 2019, which cost us some water repellency and none of our customers.
	</p>

	<h2 id="stores" class="mt-14 scroll-mt-24 text-2xl">Stores</h2>
	<ul class="mt-5 grid gap-5 sm:grid-cols-3">
		{#each stores as { city, address, hours } (city)}
			<li class="rounded-lg bg-mist p-5 text-sm">
				<h3 class="text-base tracking-normal">{city}</h3>
				<p class="mt-1 text-muted">{address}<br />{hours}</p>
			</li>
		{/each}
	</ul>
</div>
