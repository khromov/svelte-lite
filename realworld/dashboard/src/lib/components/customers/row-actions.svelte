<script lang="ts">
	import CopyIcon from '@lucide/svelte/icons/copy';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { toast } from 'svelte-sonner';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { CustomerRow } from './table';

	let { customer, ondelete }: { customer: CustomerRow; ondelete: (customers: CustomerRow[]) => void } = $props();

	async function copyId() {
		try {
			await navigator.clipboard.writeText(customer.id);
			toast.success(`Copied ${customer.id}`);
		} catch {
			toast.error('The browser did not allow copying', { description: customer.id });
		}
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })} aria-label="Actions for {customer.name}">
		<EllipsisIcon />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end">
		<DropdownMenu.Item>
			{#snippet child({ props })}<a href="/customers/{customer.id}" {...props}><ExternalLinkIcon />Open</a>{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Item onSelect={copyId}><CopyIcon />Copy ID</DropdownMenu.Item>
		<DropdownMenu.Separator />
		<DropdownMenu.Item variant="destructive" onSelect={() => ondelete([customer])}><Trash2Icon />Delete…</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
