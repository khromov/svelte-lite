<script lang="ts">
	import { resolve } from '$app/paths';
	import { reveal } from '#lib/reveal.ts';
	import History from '@lucide/svelte/icons/history';
	import Inbox from '@lucide/svelte/icons/inbox';
	import RotateCw from '@lucide/svelte/icons/rotate-cw';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import Split from '@lucide/svelte/icons/split';

	const stops = [
		{
			icon: Inbox,
			title: 'Taken in',
			text: 'One call from your backend. We write the event to three zones before we answer, so a 202 means that it is safe.',
			href: resolve('docs/sending-events'),
			link: 'Sending events'
		},
		{
			icon: ShieldCheck,
			title: 'Signed',
			text: 'Each endpoint has a secret of its own. Rotate one while events keep flowing: both signatures go out until you are done.',
			href: resolve('docs/verifying-signatures'),
			link: 'Signatures'
		},
		{
			icon: Split,
			title: 'Routed',
			text: 'Send by event type, by customer or by what is in the payload. Reshape it on the way for the partner with an API from 2011.',
			href: resolve('docs/routing-rules'),
			link: 'Routing rules'
		},
		{
			icon: RotateCw,
			title: 'Tried again',
			text: 'Twelve attempts over three days, further apart each time. A failing endpoint waits in a queue of its own and holds up nobody else.',
			href: resolve('docs/retries-and-replay'),
			link: 'The schedule'
		},
		{
			icon: History,
			title: 'Kept',
			text: 'Every attempt stays on record with its request and response. Replay one event or an entire afternoon.',
			href: resolve('docs/retries-and-replay#replay'),
			link: 'Replay'
		}
	];
</script>

<section class="wrap" id="product">
	<div class="intro reveal" {@attach reveal}>
		<h2>Sending a webhook is easy. The other four stops are the work.</h2>
		<p class="lede">
			Most teams write the first version in an afternoon and spend the next two years on what
			happens when the other side is slow, wrong or gone. This is the route each event takes
			instead.
		</p>
	</div>

	<ol>
		{#each stops as { icon: Icon, title, text, href, link } (title)}
			<li class="reveal" {@attach reveal}>
				<span class="stop"><Icon size={22} strokeWidth={2.25} /></span>
				<h3>{title}</h3>
				<p>{text}</p>
				<a {href}>{link}</a>
			</li>
		{/each}
	</ol>
</section>

<style>
	section {
		padding-top: var(--section);
	}

	.intro {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 6fr);
		gap: 1.5rem 4rem;
		align-items: end;
	}

	ol {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		margin-top: 3.5rem;
		padding: 0;
		list-style: none;
	}

	li {
		position: relative;
		padding-inline-end: 1.75rem;
	}

	/* the road between the stops */
	li::before {
		content: '';
		position: absolute;
		top: 1.375rem;
		inset-inline: 0;
		height: 5px;
		translate: 0 -50%;
		background: var(--sign);
	}

	li:last-child::before {
		background: linear-gradient(90deg, var(--sign) 40%, transparent);
	}

	.stop {
		position: relative;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		background: var(--sign);
		color: var(--on-sign);
	}

	h3 {
		margin-top: 1.375rem;
	}

	li p {
		margin-block: 0.5rem 0.75rem;
		color: var(--ink-soft);
		font-size: 1rem;
		line-height: 1.5;
	}

	li a {
		font-size: 1rem;
		font-weight: 600;
	}

	@media (max-width: 60rem) {
		.intro {
			grid-template-columns: minmax(0, 1fr);
		}

		ol {
			grid-template-columns: minmax(0, 1fr);
		}

		li {
			display: grid;
			grid-template-columns: 2.75rem minmax(0, 1fr);
			column-gap: 1.25rem;
			padding: 0 0 2.25rem;
		}

		li > :not(.stop) {
			grid-column: 2;
		}

		li a {
			justify-self: start;
		}

		.stop {
			grid-row: 1 / span 3;
		}

		h3 {
			margin-top: 0.625rem;
		}

		li::before,
		li:last-child::before {
			inset: 0 auto 0 1.375rem;
			width: 5px;
			height: auto;
			translate: -50% 0;
			background: var(--sign);
		}

		li:last-child::before {
			bottom: 50%;
		}
	}
</style>
