<script lang="ts">
	import { toast } from 'svelte-sonner';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { postAction } from '#lib/post-action.js';
	import type { CustomerRow } from './table';

	let { customers = $bindable(), ondeleted }: { customers: CustomerRow[]; ondeleted?: () => void } = $props();

	let busy = $state(false);
	const what = $derived(customers.length === 1 ? customers[0].name : `${customers.length} customers`);

	async function confirm() {
		busy = true;
		const deleted = what;
		const result = await postAction('/customers?/delete', { ids: customers.map((customer) => customer.id) });
		busy = false;
		if (result.type !== 'success') return toast.error('Nothing was deleted', { description: 'Try again in a moment.' });
		customers = [];
		toast.success(`Deleted ${deleted}`);
		ondeleted?.();
	}
</script>

<AlertDialog.Root bind:open={() => customers.length > 0, (open) => !open && !busy && (customers = [])}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Delete {what}?</AlertDialog.Title>
			<AlertDialog.Description>The invoices, notes and schedules go with it. This cannot be undone.</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" disabled={busy} onclick={confirm}>Delete</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
