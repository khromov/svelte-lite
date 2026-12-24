<script lang="ts">
	import UserMinusIcon from '@lucide/svelte/icons/user-minus';
	import UserPlusIcon from '@lucide/svelte/icons/user-plus';
	import { toast } from 'svelte-sonner';
	import MemberAvatar from '#lib/components/app/member-avatar.svelte';
	import InviteDialog from '#lib/components/settings/invite-dialog.svelte';
	import SettingsCard from '#lib/components/settings/settings-card.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { formatRelative } from '#lib/format.js';
	import { ROLES, keysOf } from '#lib/labels.js';
	import { postAction } from '#lib/post-action.js';
	import type { Member, Role } from '#lib/types.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let inviting = $state(false);
	let removing = $state.raw<Member | null>(null);

	async function changeRole(member: Member, role: Role) {
		const result = await postAction('?/role', { id: member.id, role });
		if (result.type === 'success') toast.success(`${member.name} is now ${ROLES[role].label.toLowerCase()}`);
		else toast.error('The role could not be changed');
	}

	async function remove(member: Member) {
		const result = await postAction('?/remove', { id: member.id });
		removing = null;
		if (result.type === 'success') toast.success(`${member.name} is no longer a member`);
		else toast.error(`${member.name} could not be removed`);
	}
</script>

<SettingsCard title="Members" description="{data.members.length} people can sign in to the admin.">
	<ul class="grid">
		{#each data.members as member (member.id)}
			<li class="flex flex-wrap items-center gap-x-3 gap-y-2 border-b py-3 first:pt-0 last:border-0 last:pb-0">
				<MemberAvatar {member} class="size-9 text-base" />
				<div class="min-w-0 flex-1">
					<p class="flex items-center gap-2 text-sm font-medium">{member.name}{#if member.id === data.member.id}<Badge variant="secondary">You</Badge>{/if}</p>
					<p class="text-muted-foreground truncate text-xs">
						{member.email} · {member.lastActive ? `active ${formatRelative(member.lastActive).toLowerCase()}` : 'invited'}
					</p>
				</div>
				{#if member.role === 'owner'}
					<span class="text-muted-foreground px-3 text-sm">{ROLES.owner.label}</span>
				{:else}
					<Select.Root type="single" bind:value={() => member.role, (role) => changeRole(member, role as Role)}>
						<Select.Trigger size="sm" class="w-28" aria-label="Role of {member.name}">{ROLES[member.role].label}</Select.Trigger>
						<Select.Content align="end" class="w-64">
							{#each keysOf(ROLES).filter((role) => role !== 'owner') as role (role)}
								<Select.Item value={role} label={ROLES[role].label}>
									<span><span class="block">{ROLES[role].label}</span><span class="text-muted-foreground block text-xs">{ROLES[role].description}</span></span>
								</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Button {...props} variant="ghost" size="icon-sm" aria-label="Remove {member.name}" onclick={() => (removing = member)}><UserMinusIcon /></Button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Remove</Tooltip.Content>
					</Tooltip.Root>
				{/if}
			</li>
		{/each}
	</ul>
	{#snippet footer()}<Button onclick={() => (inviting = true)}><UserPlusIcon />Invite somebody</Button>{/snippet}
</SettingsCard>

<InviteDialog bind:open={inviting} data={data.form} />

<AlertDialog.Root bind:open={() => removing !== null, (open) => !open && (removing = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Remove {removing?.name}?</AlertDialog.Title>
			<AlertDialog.Description>They are signed out at once. Their customers and tasks stay, without an owner.</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={() => removing && remove(removing)}>Remove</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
