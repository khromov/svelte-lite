<script lang="ts">
	import { resolve } from '$app/paths';
	import { site } from '#lib/site.ts';
	import Logo from './Logo.svelte';
	import NewsletterForm from './NewsletterForm.svelte';

	const groups = [
		{
			title: 'Product',
			links: [
				{ href: resolve('pricing'), label: 'Pricing' },
				{ href: resolve('docs/routing-rules'), label: 'Routing' },
				{ href: resolve('docs/retries-and-replay'), label: 'Retries and replay' },
				{ href: resolve('docs/verifying-signatures'), label: 'Signatures' }
			]
		},
		{
			title: 'Developers',
			links: [
				{ href: resolve('docs/quickstart'), label: 'Quickstart' },
				{ href: resolve('docs/cli'), label: 'Command line' },
				{ href: resolve('docs/errors'), label: 'Errors and limits' },
				{ href: resolve('/blog/rss.xml'), label: 'RSS' }
			]
		},
		{
			title: 'Company',
			links: [
				{ href: resolve('about'), label: 'About' },
				{ href: resolve('blog'), label: 'Blog' },
				{ href: resolve('contact'), label: 'Contact' },
				{ href: resolve('legal/privacy'), label: 'Privacy' },
				{ href: resolve('legal/terms'), label: 'Terms' }
			]
		}
	];
</script>

<footer>
	<div class="wrap">
		<div class="top">
			<div class="newsletter">
				<Logo />
				<NewsletterForm />
			</div>
			<div class="groups">
				{#each groups as { title, links } (title)}
					<nav aria-label={title}>
						<h2>{title}</h2>
						<ul>
							{#each links as { href, label } (label)}
								<li><a {href}>{label}</a></li>
							{/each}
						</ul>
					</nav>
				{/each}
			</div>
		</div>
		<p class="legal">
			<span>© 2026 {site.name} Systems B.V., Utrecht</span>
			<a href="mailto:{site.email}">{site.email}</a>
		</p>
	</div>
</footer>

<style>
	footer {
		--link: var(--on-sign);

		padding-block: 4rem 2rem;
		background: var(--sign);
		color: var(--on-sign);
	}

	.top {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: 3rem clamp(2rem, 8vw, 7rem);
	}

	.newsletter {
		display: grid;
		gap: 2rem;
		align-content: start;
	}

	.groups {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
		gap: 2rem;
	}

	h2 {
		margin-bottom: 0.875rem;
		font-size: 1.0625rem;
		letter-spacing: 0;
	}

	ul {
		display: grid;
		gap: 0.5rem;
		padding: 0;
		list-style: none;
	}

	li a {
		color: var(--on-sign-soft);
		text-decoration: none;
	}

	li a:hover {
		color: var(--on-sign);
		text-decoration: underline;
	}

	.legal {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem 2rem;
		margin-top: 3.5rem;
		padding-top: 1.5rem;
		border-top: 2px solid var(--on-sign-soft);
		font-size: 0.9375rem;
	}

	@media (max-width: 54rem) {
		.top {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
