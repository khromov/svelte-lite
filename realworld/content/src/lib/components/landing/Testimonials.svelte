<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import type { EmblaCarouselType } from 'embla-carousel';
	import emblaCarouselSvelte from 'embla-carousel-svelte';

	const quotes = [
		{
			text: 'We had a Slack channel where support asked engineering whether a webhook went out. We archived it in March.',
			name: 'Ines Okafor',
			role: 'Head of Platform, Harbourline'
		},
		{
			text: 'A partner was down for nine hours over a weekend. On Monday they had every event, in order, and I found out from the report.',
			name: 'Tomasz Reuter',
			role: 'Staff Engineer, Norrbank'
		},
		{
			text: 'I deleted eleven hundred lines of retry code. That was the best pull request of my year.',
			name: 'Mei Lindqvist',
			role: 'Backend Lead, Tallyfield'
		},
		{
			text: 'Our customers debug their own endpoints in the portal now. Integration tickets are down by two thirds.',
			name: 'Dário Pinto',
			role: 'Developer Relations, Pennant'
		}
	];

	let embla: EmblaCarouselType;
	let selected = $state(0);
	let can_go_back = $state(false);
	let can_go_on = $state(true);

	function update() {
		selected = embla.selectedScrollSnap();
		can_go_back = embla.canScrollPrev();
		can_go_on = embla.canScrollNext();
	}

	function on_init(event: CustomEvent<EmblaCarouselType>) {
		embla = event.detail;
		embla.on('select', update).on('reInit', update);
		update();
	}
</script>

<section aria-roledescription="carousel" aria-label="What customers say">
	<div class="wrap">
		<!-- svelte-ignore action_deprecated (embla has no attachment yet) -->
		<div
			class="viewport"
			use:emblaCarouselSvelte={{ options: { align: 'start' }, plugins: [] }}
			onemblaInit={on_init}
		>
			<div class="slides">
				{#each quotes as { text, name, role }, index (name)}
					<figure
						role="group"
						aria-roledescription="slide"
						aria-label="{index + 1} of {quotes.length}"
						class={{ current: index === selected }}
					>
						<blockquote>{text}</blockquote>
						<figcaption><b>{name}</b> {role}</figcaption>
					</figure>
				{/each}
			</div>
		</div>

		<div class="controls">
			<button type="button" onclick={() => embla.scrollPrev()} disabled={!can_go_back}>
				<ArrowLeft /><span class="visually-hidden">Previous</span>
			</button>
			<button type="button" onclick={() => embla.scrollNext()} disabled={!can_go_on}>
				<ArrowRight /><span class="visually-hidden">Next</span>
			</button>
			<div class="dots">
				{#each quotes as { name }, index (name)}
					<button
						type="button"
						aria-label="Go to {index + 1}"
						aria-current={index === selected}
						onclick={() => embla.scrollTo(index)}
					></button>
				{/each}
			</div>
		</div>
	</div>
</section>

<style>
	section {
		padding-top: var(--section);
	}

	.viewport {
		overflow: hidden;
		border-top: 5px solid var(--sign);
	}

	.slides {
		display: flex;
		touch-action: pan-y pinch-zoom;
	}

	figure {
		flex: 0 0 min(100%, 46rem);
		padding: 2.5rem 3rem 0.5rem 0;
		opacity: 0.4;
		transition: opacity 0.3s;
	}

	.current {
		opacity: 1;
	}

	blockquote {
		font-size: clamp(1.5rem, 3.2vw, 2.25rem);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.22;
		text-wrap: balance;
	}

	figcaption {
		margin-top: 1.5rem;
		color: var(--ink-soft);
	}

	figcaption b {
		color: var(--ink);
	}

	.controls {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-top: 2rem;
	}

	.controls > button {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border: 2px solid var(--ink);
		border-radius: 50%;
		background: none;
	}

	.controls > button:disabled {
		cursor: default;
		opacity: 0.3;
	}

	.dots {
		display: flex;
		margin-inline-start: 0.75rem;
	}

	/* the target is larger than what is drawn */
	.dots button {
		width: 1.5rem;
		height: 1.5rem;
		padding: 0.4375rem;
		border: 0;
		background: none;
	}

	.dots button::before {
		content: '';
		display: block;
		height: 100%;
		border-radius: 50%;
		background: var(--rule);
	}

	.dots button[aria-current='true']::before {
		background: var(--sign);
	}
</style>
