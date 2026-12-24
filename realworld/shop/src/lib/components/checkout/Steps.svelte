<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import { page } from '$app/state';

	const steps = [
		{ href: '/checkout/details', label: 'Your details' },
		{ href: '/checkout/delivery', label: 'Delivery' },
		{ href: '/checkout/payment', label: 'Payment' }
	];

	const current = $derived(steps.findIndex(({ href }) => page.url.pathname === href));
</script>

<nav aria-label="Checkout">
	<ol class="flex items-center gap-3 text-sm">
		{#each steps as { href, label }, i (href)}
			<li class="flex items-center gap-3" aria-current={i === current ? 'step' : undefined}>
				{#if i > 0}<span class="h-px w-5 bg-line sm:w-10" aria-hidden="true"></span>{/if}
				<span class={['flex items-center gap-2', i === current ? 'font-semibold' : 'text-muted']}>
					<span
						class={[
							'flex size-6 items-center justify-center rounded-full text-xs font-semibold',
							i < current ? 'bg-pine text-white' : i === current ? 'bg-ink text-white' : 'bg-line text-ink'
						]}
					>
						{#if i < current}<Check size={14} aria-hidden="true" />{:else}{i + 1}{/if}
					</span>
					{#if i < current}
						<a {href} class="hover:text-ink hover:underline max-sm:sr-only">{label}</a>
					{:else}
						<span class={i === current ? '' : 'max-sm:sr-only'}>{label}</span>
					{/if}
				</span>
			</li>
		{/each}
	</ol>
</nav>
