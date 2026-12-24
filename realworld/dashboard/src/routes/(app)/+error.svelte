<script lang="ts">
	import { page } from '$app/state';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
</script>

<svelte:head><title>{page.status} · Cadence</title></svelte:head>

<Empty.Root>
	<Empty.Header>
		<Empty.Media variant="icon"><SearchXIcon /></Empty.Media>
		<Empty.Title>{page.error?.message}</Empty.Title>
		<Empty.Description>
			{page.status === 404 ? 'It may have been deleted, or the link has a typo in it.' : 'Try again in a moment.'}
		</Empty.Description>
	</Empty.Header>
	<Empty.Content>
		<Button href="/customers" variant="outline">See all customers</Button>
	</Empty.Content>
</Empty.Root>
