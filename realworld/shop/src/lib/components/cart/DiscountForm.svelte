<script lang="ts">
	import Tag from '@lucide/svelte/icons/tag';
	import X from '@lucide/svelte/icons/x';
	import { slide } from 'svelte/transition';
	import { enhance } from '$app/forms';
	import { getCart } from '#lib/cart.svelte.ts';
	import type { Discount } from '#lib/types.ts';
	import Button from '#lib/components/ui/Button.svelte';

	const cart = getCart();
	const id = $props.id();

	let open = $state(false);
	let checking = $state(false);
	let error = $state<string>();
</script>

{#if cart.discount}
	<p class="flex items-center gap-2 text-sm">
		<Tag size={15} class="text-pine" aria-hidden="true" />
		<span><strong>{cart.discount.code}</strong> <span class="text-muted">{cart.discount.label}</span></span>
		<button type="button" class="ml-auto rounded p-1 text-muted hover:bg-mist hover:text-ink" aria-label="Remove discount code" onclick={() => cart.setDiscount(null)}>
			<X size={15} />
		</button>
	</p>
{:else}
	<button type="button" class="text-sm underline underline-offset-4 hover:text-pine" aria-expanded={open} aria-controls="{id}-form" onclick={() => (open = !open)}>
		Have a discount code?
	</button>
	{#if open}
		<form
			id="{id}-form"
			method="POST"
			action="/cart?/discount"
			class="pt-3"
			transition:slide={{ duration: 180 }}
			{@attach enhance<{ discount: Discount }, { message: string }>(() => {
				checking = true;
				return ({ result }) => {
					checking = false;
					error = undefined;
					if (result.type === 'success') {
						cart.setDiscount(result.data?.discount ?? null);
						open = false;
					} else if (result.type === 'failure') {
						error = result.data?.message;
					} else {
						error = 'We could not check that code. Try again?';
					}
				};
			})}
		>
			<div class="flex gap-2">
				<input
					name="code"
					class="field uppercase placeholder:normal-case"
					placeholder="Code"
					aria-label="Discount code"
					autocomplete="off"
					required
					aria-invalid={error ? 'true' : undefined}
					aria-describedby={error ? `${id}-error` : undefined}
				/>
				<Button type="submit" variant="secondary" loading={checking}>Apply</Button>
			</div>
			{#if error}<p id="{id}-error" class="mt-1.5 text-sm text-signal">{error}</p>{/if}
		</form>
	{/if}
{/if}
