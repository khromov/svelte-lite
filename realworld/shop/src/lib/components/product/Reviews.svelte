<script lang="ts">
	import BadgeCheck from '@lucide/svelte/icons/badge-check';
	import { flip } from 'svelte/animate';
	import { fade, slide } from 'svelte/transition';
	import Button from '#lib/components/ui/Button.svelte';
	import Stars from '#lib/components/ui/Stars.svelte';
	import { date, plural } from '#lib/format.ts';
	import type { Review } from '#lib/types.ts';
	import ReviewForm from './ReviewForm.svelte';

	let { reviews, rating }: { reviews: Review[]; rating: number } = $props();

	let writing = $state(false);
	let sort = $state<'newest' | 'highest' | 'lowest'>('newest');
	let all = $state(false);

	const counts = $derived([5, 4, 3, 2, 1].map((stars) => ({ stars, count: reviews.filter((review) => review.rating === stars).length })));
	const sorted = $derived(
		sort === 'newest' ? reviews : reviews.toSorted((a, b) => (sort === 'highest' ? b.rating - a.rating : a.rating - b.rating))
	);
	const visible = $derived(all ? sorted : sorted.slice(0, 4));
</script>

<section id="reviews" aria-labelledby="reviews-title" class="scroll-mt-24 border-t border-line pt-14">
	<div class="grid gap-10 lg:grid-cols-[20rem_1fr] lg:gap-16">
		<div>
			<h2 id="reviews-title" class="text-2xl">Reviews</h2>
			<p class="mt-4 flex items-end gap-3">
				<span class="text-5xl font-bold tracking-tight">{rating.toFixed(1)}</span>
				<span class="pb-1 text-sm text-muted"><Stars {rating} /><br />{plural(reviews.length, 'review')}</span>
			</p>
			<dl class="mt-6 space-y-2 text-sm">
				{#each counts as { stars, count } (stars)}
					<div class="flex items-center gap-3">
						<dt class="w-12 shrink-0 text-muted">{plural(stars, 'star')}</dt>
						<dd class="flex grow items-center gap-3">
							<span class="h-1.5 grow overflow-hidden rounded-full bg-line">
								<span class="block h-full rounded-full bg-star transition-[width] duration-500" style:width="{(count / reviews.length) * 100}%"></span>
							</span>
							<span class="w-4 text-right tabular-nums">{count}</span>
						</dd>
					</div>
				{/each}
			</dl>
			<Button variant="secondary" class="mt-7 w-full" aria-expanded={writing} onclick={() => (writing = !writing)}>
				{writing ? 'Never mind' : 'Write a review'}
			</Button>
		</div>

		<div>
			{#if writing}
				<div transition:slide={{ duration: 250 }}>
					<div class="mb-10 rounded-lg bg-mist p-6"><ReviewForm onsaved={() => (writing = false)} /></div>
				</div>
			{/if}

			<div class="flex items-center justify-between border-b border-line pb-3 text-sm">
				<span class="text-muted">Showing {visible.length} of {reviews.length}</span>
				<label class="flex items-center gap-2">
					<span class="text-muted">Sort by</span>
					<select bind:value={sort} class="rounded border-0 bg-transparent py-1 pr-1 font-medium">
						<option value="newest">Newest</option>
						<option value="highest">Highest rated</option>
						<option value="lowest">Lowest rated</option>
					</select>
				</label>
			</div>

			<ul>
				{#each visible as review (review.id)}
					<li class="border-b border-line py-7" animate:flip={{ duration: 250 }} in:fade={{ duration: 200 }}>
						<article>
							<div class="flex items-center justify-between gap-4">
								<Stars rating={review.rating} size={15} />
								<time datetime={review.date} class="text-sm text-muted">{date(review.date)}</time>
							</div>
							<h3 class="mt-2.5 text-base tracking-normal">{review.title}</h3>
							<p class="mt-1.5 max-w-prose text-sm leading-relaxed text-ink/85">{review.body}</p>
							<p class="mt-3 flex items-center gap-1.5 text-sm text-muted">
								{review.author}
								{#if review.verified}
									<BadgeCheck size={15} class="ml-2 text-pine" aria-hidden="true" /> Verified purchase
								{/if}
							</p>
						</article>
					</li>
				{/each}
			</ul>

			{#if reviews.length > 4}
				<Button variant="ghost" class="mt-4" onclick={() => (all = !all)}>{all ? 'Show fewer' : `Show all ${reviews.length} reviews`}</Button>
			{/if}
		</div>
	</div>
</section>
