<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue, HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLButtonAttributes, 'class'> {
		label: string;
		class?: ClassValue;
		children: Snippet;
	}

	let { label, class: className, children, ...rest }: Props = $props();
</script>

<button
	type="button"
	aria-label={label}
	class={['inline-flex size-10 items-center justify-center rounded-md transition-colors hover:bg-mist disabled:opacity-40', className]}
	{...rest}
>
	{@render children()}
</button>
