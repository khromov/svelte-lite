<script lang="ts">
	import { slide } from 'svelte/transition';
	import { enhance } from '$app/forms';
	import Button from '#lib/components/ui/Button.svelte';

	const id = $props.id();

	let sending = $state(false);
	let error = $state<string>();
	let done = $state<string>();
</script>

{#if done}
	<p class="rounded-md bg-pine-soft px-4 py-3 text-sm text-pine" role="status" in:slide={{ duration: 180 }}>{done}</p>
{:else}
	<form
		method="POST"
		action="/newsletter"
		novalidate
		{@attach enhance<{ message: string }, { message: string }>(() => {
			sending = true;
			return ({ result }) => {
				sending = false;
				error = result.type === 'failure' ? result.data?.message : result.type === 'error' ? 'Something went wrong. Try again?' : undefined;
				if (result.type === 'success') done = result.data?.message;
			};
		})}
	>
		<label for={id} class="mb-1.5 block text-sm font-medium">New products and repair tips, once a month</label>
		<div class="flex gap-2">
			<input
				{id}
				name="email"
				type="email"
				autocomplete="email"
				placeholder="you@example.com"
				class="field"
				aria-invalid={error ? 'true' : undefined}
				aria-describedby={error ? `${id}-error` : undefined}
			/>
			<Button type="submit" loading={sending}>Sign up</Button>
		</div>
		{#if error}<p id="{id}-error" class="mt-1.5 text-sm text-signal">{error}</p>{/if}
	</form>
{/if}
