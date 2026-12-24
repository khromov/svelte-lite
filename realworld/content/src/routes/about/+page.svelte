<script lang="ts">
	import type { Picture } from '@sveltejs/enhanced-img';
	import CallToAction from '#lib/components/landing/CallToAction.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { reveal } from '#lib/reveal.ts';

	const portraits = import.meta.glob<Picture>('../../lib/assets/team/*.png', {
		query: { enhanced: true, w: '640;320' },
		import: 'default',
		eager: true
	});

	const team = [
		{ name: 'Lotte Verhagen', role: 'Founder, engineering', file: 'lotte' },
		{ name: 'Samir Haddad', role: 'Founder, product', file: 'samir' },
		{ name: 'Yuki Tanabe', role: 'Delivery engine', file: 'yuki' },
		{ name: 'Brónagh Kelly', role: 'Reliability', file: 'bronagh' },
		{ name: 'Mateus Rocha', role: 'SDKs and docs', file: 'mateus' },
		{ name: 'Priya Raman', role: 'Customers', file: 'priya' }
	];

	const milestones = [
		{ year: '2022', text: 'Lotte writes the fourth webhook queue of her career, at a payments company in Utrecht, and decides that it will be the last.' },
		{ year: '2023', text: 'Wayside carries its first events: 212 of them in a week, for a bakery that sells online.' },
		{ year: '2024', text: 'The delivery engine is rewritten in Rust. The customer portal opens. We are six people.' },
		{ year: '2025', text: 'A second region in Virginia, and a full copy of everything in each.' },
		{ year: '2026', text: 'Three billion events in one month. We are still under twenty people, and mean to stay that way.' }
	];

	const rules = [
		{
			title: 'Say what happened',
			text: 'Our status page is written by the person who fixed it, and every incident gets a post with times and causes in it.'
		},
		{
			title: 'No way in without a way out',
			text: 'If a feature would make it harder to leave, we do not ship it until the export works.'
		},
		{
			title: 'Dull technology, watched closely',
			text: 'Postgres, a log and a scheduler. We spend the time that this saves on measuring them.'
		}
	];
</script>

<Seo
	title="About"
	description="Wayside is eighteen people in Utrecht and elsewhere who think that delivering a webhook should be somebody’s whole job."
/>

<section class="wrap top">
	<h1>Somebody’s whole job</h1>
	<div class="story">
		<p>
			Every product that other software depends on ends up with a piece of code that sends webhooks.
			It starts as a loop over a table. A year on it has a queue, a backoff schedule, a page for
			support and an engineer who is afraid to go on holiday.
		</p>
		<p>
			We have each been that engineer. Wayside is the version that we wished we could have bought:
			it does one thing, keeps a record of having done it, and lets you go home.
		</p>
	</div>
</section>

<section class="wrap block">
	<h2>How we got here</h2>
	<ol>
		{#each milestones as { year, text } (year)}
			<li class="reveal" {@attach reveal}>
				<b>{year}</b>
				<p>{text}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="wrap block">
	<h2>What we hold ourselves to</h2>
	<dl>
		{#each rules as { title, text } (title)}
			<div>
				<dt>{title}</dt>
				<dd>{text}</dd>
			</div>
		{/each}
	</dl>
</section>

<section class="wrap block">
	<h2>The people you will hear from</h2>
	<ul>
		{#each team as { name, role, file } (file)}
			<li>
				<enhanced:img
					src={portraits[`../../lib/assets/team/${file}.png`]}
					sizes="(min-width: 54rem) 12rem, 45vw"
					alt="Portrait of {name}"
					loading="lazy"
				/>
				<b>{name}</b>
				<span>{role}</span>
			</li>
		{/each}
	</ul>
</section>

<CallToAction />

<style>
	.top {
		display: grid;
		grid-template-columns: minmax(0, 6fr) minmax(0, 7fr);
		gap: 2rem clamp(2rem, 6vw, 6rem);
		padding-top: clamp(3rem, 7vw, 5.5rem);
	}

	.story {
		display: grid;
		gap: 1.25rem;
		font-size: 1.25rem;
		line-height: 1.5;
	}

	.block {
		padding-top: var(--section);
	}

	.block > :not(h2) {
		margin-top: 2.25rem;
		padding: 0;
		list-style: none;
	}

	ol li {
		display: grid;
		grid-template-columns: 8rem minmax(0, 40rem);
		gap: 0 2rem;
		padding-block: 1.25rem 1.125rem;
		border-top: 1px solid var(--rule);
	}

	ol b {
		font-size: 1.75rem;
		font-weight: 800;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}

	dl {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
		gap: 2rem;
	}

	dt {
		padding-top: 1rem;
		border-top: 5px solid var(--sign);
		font-size: 1.3125rem;
		font-weight: 700;
		letter-spacing: -0.015em;
	}

	dd {
		margin-top: 0.5rem;
		color: var(--ink-soft);
	}

	ul {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 2rem 1.5rem;
	}

	ul :global(img) {
		width: 100%;
		border-radius: 10px;
	}

	ul b,
	ul span {
		display: block;
		line-height: 1.35;
	}

	ul b {
		margin-top: 0.875rem;
	}

	ul span {
		color: var(--ink-soft);
		font-size: 0.9375rem;
	}

	@media (max-width: 54rem) {
		.top {
			grid-template-columns: minmax(0, 1fr);
		}

		ol li {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.5rem;
		}

		ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
