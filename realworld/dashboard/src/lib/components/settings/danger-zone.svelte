<script lang="ts">
	import { toast } from 'svelte-sonner';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import SettingsCard from './settings-card.svelte';

	let { workspace }: { workspace: string } = $props();

	const uid = $props.id();
	let open = $state(false);
	let typed = $state('');

	function confirm() {
		open = false;
		toast.info('The workspace is still here', { description: 'It cannot be deleted in the demo.' });
	}
</script>

<SettingsCard title="Delete the workspace" description="Removes all customers, schedules and members. There is no way back.">
	<div>
		<AlertDialog.Root bind:open onOpenChange={() => (typed = '')}>
			<AlertDialog.Trigger class={buttonVariants({ variant: 'destructive' })}>Delete {workspace}…</AlertDialog.Trigger>
			<AlertDialog.Content>
				<AlertDialog.Header>
					<AlertDialog.Title>Delete {workspace}?</AlertDialog.Title>
					<AlertDialog.Description>Everybody loses access at once, also your customers.</AlertDialog.Description>
				</AlertDialog.Header>
				<div class="grid gap-2">
					<Label for="{uid}-name">Type <strong>{workspace}</strong> to confirm</Label>
					<Input id="{uid}-name" autocomplete="off" bind:value={typed} />
				</div>
				<AlertDialog.Footer>
					<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
					<AlertDialog.Action variant="destructive" disabled={typed !== workspace} onclick={confirm}>Delete</AlertDialog.Action>
				</AlertDialog.Footer>
			</AlertDialog.Content>
		</AlertDialog.Root>
	</div>
</SettingsCard>
