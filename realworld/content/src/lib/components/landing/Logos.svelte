<script lang="ts">
	const files = import.meta.glob<string>('../../assets/logos/*.svg', {
		query: '?url',
		import: 'default',
		eager: true
	});

	const customers = [
		{ name: 'Harbourline', file: 'harbourline' },
		{ name: 'Oat & Ember', file: 'oat-ember' },
		{ name: 'Tallyfield', file: 'tallyfield' },
		{ name: 'Norrbank', file: 'norrbank' },
		{ name: 'Pennant', file: 'pennant' },
		{ name: 'Kilnworks', file: 'kilnworks' }
	];
</script>

<section class="wrap" aria-label="Customers">
	<p>Products that send their webhooks through Wayside</p>
	<ul>
		{#each customers as { name, file } (file)}
			<li><img src={files[`../../assets/logos/${file}.svg`]} alt={name} height="32" width="160" /></li>
		{/each}
	</ul>
</section>

<style>
	section {
		padding-block: 3.5rem 0;
	}

	p {
		color: var(--ink-soft);
		font-size: 0.9375rem;
		font-weight: 600;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		align-items: center;
		gap: 1.5rem 2rem;
		margin-top: 1.25rem;
		padding: 0;
		list-style: none;
	}

	img {
		width: 100%;
		max-width: 10rem;
		height: 2rem;
		object-fit: contain;
		object-position: left center;
		opacity: 0.8;
	}

	:global(.dark) img {
		filter: invert(1);
	}

	@media (max-width: 54rem) {
		ul {
			grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
		}
	}
</style>
