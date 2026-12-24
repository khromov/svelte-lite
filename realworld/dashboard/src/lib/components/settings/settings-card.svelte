<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import type { Snippet } from 'svelte';

	let { title, description, footer, children }: { title: string; description?: string; footer?: Snippet; children: Snippet } = $props();
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>{title}</Card.Title>
		{#if description}<Card.Description>{description}</Card.Description>{/if}
	</Card.Header>
	<Card.Content>{@render children()}</Card.Content>
	{#if footer}<Card.Footer class="justify-end gap-2 border-t">{@render footer()}</Card.Footer>{/if}
</Card.Root>
