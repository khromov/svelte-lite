<script lang="ts">
	import Star from '@lucide/svelte/icons/star';
	import { enhance } from '$app/forms';
	import Button from '#lib/components/ui/Button.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import { toasts } from '#lib/toasts.svelte.ts';

	let { onsaved }: { onsaved: () => void } = $props();

	const id = $props.id();
	const words = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

	let rating = $state(0);
	let hovered = $state(0);
	let body = $state('');
	let sending = $state(false);
	let errors = $state<Record<string, string>>({});

	const highlighted = $derived(hovered || rating);
</script>

<form
	method="POST"
	action="?/review"
	novalidate
	{@attach enhance<{ saved: true }, { errors: Record<string, string> }>(() => {
		sending = true;
		return async ({ result, update }) => {
			errors = result.type === 'failure' ? (result.data?.errors ?? {}) : {};
			await update();
			sending = false;
			if (result.type === 'success') {
				toasts.show('Thank you, your review is online');
				onsaved();
			}
		};
	})}
>
	<fieldset aria-describedby={errors.rating ? `${id}-rating` : undefined}>
		<legend class="mb-1.5 text-sm font-medium">Your rating</legend>
		<div class="flex items-center" onpointerleave={() => (hovered = 0)} role="presentation">
			{#each [1, 2, 3, 4, 5] as value (value)}
				<label class="cursor-pointer rounded p-0.5 has-focus-visible:outline-2 has-focus-visible:outline-pine" onpointerenter={() => (hovered = value)}>
					<input type="radio" name="rating" {value} bind:group={rating} class="sr-only" aria-label="{value} {value === 1 ? 'star' : 'stars'}" />
					<Star size={26} class={value <= highlighted ? 'fill-star text-star' : 'text-muted'} />
				</label>
			{/each}
			<span class="ml-3 text-sm text-muted">{words[highlighted]}</span>
		</div>
		{#if errors.rating}<p id="{id}-rating" class="mt-1 text-sm text-signal">{errors.rating}</p>{/if}
	</fieldset>

	<div class="mt-5 grid gap-5 sm:grid-cols-2">
		<TextField label="Name" name="author" autocomplete="given-name" error={errors.author} />
		<TextField label="Title" name="title" placeholder="In a few words" error={errors.title} />
	</div>

	<div class="mt-5">
		<label for="{id}-body" class="mb-1.5 block text-sm font-medium">Your review</label>
		<textarea
			id="{id}-body"
			name="body"
			rows="4"
			maxlength="600"
			bind:value={body}
			class="field"
			placeholder="How does it fit, and what do you use it for?"
			aria-invalid={errors.body ? 'true' : undefined}
		></textarea>
		<p class="mt-1.5 flex justify-between text-sm">
			<span class="text-signal">{errors.body}</span>
			<span class="text-muted tabular-nums">{body.length} / 600</span>
		</p>
	</div>

	<Button type="submit" loading={sending} class="mt-3">Post review</Button>
</form>
