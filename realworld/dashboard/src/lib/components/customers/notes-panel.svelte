<script lang="ts">
	import { enhance } from '$app/forms';
	import { fade, slide } from 'svelte/transition';
	import MemberAvatar from '#lib/components/app/member-avatar.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { formatRelative } from '#lib/format.js';
	import type { Member, Note } from '#lib/types.js';

	let { notes, members, error }: { notes: Note[]; members: Member[]; error?: string } = $props();

	const uid = $props.id();
	const LIMIT = 500;
	let body = $state('');
	let saving = $state(false);
	const left = $derived(LIMIT - body.length);
	/** What the server said is about what was sent, and not about what is typed after that */
	let edited = $state(false);
	const problem = $derived(edited ? undefined : error);
</script>

<div class="grid max-w-2xl gap-6">
	<form
		method="POST"
		action="?/note"
		class="grid gap-2"
		{@attach enhance(() => {
			saving = true;
			edited = false;
			return async ({ result, update }) => {
				await update({ navigate: false, reset: false });
				if (result.type === 'success') body = '';
				saving = false;
			};
		})}
	>
		<label for="{uid}-note" class="sr-only">New note</label>
		<Textarea
			id="{uid}-note"
			name="body"
			rows={3}
			placeholder="What did you talk about?"
			bind:value={body}
			oninput={() => (edited = true)}
			aria-invalid={!!problem || left < 0}
			aria-describedby="{uid}-hint"
		/>
		<div class="flex items-center justify-between">
			<p id="{uid}-hint" class={['text-xs', problem || left < 0 ? 'text-destructive' : 'text-muted-foreground']}>{problem ?? `${left} characters left`}</p>
			<Button type="submit" size="sm" disabled={saving || left < 0}>Add note</Button>
		</div>
	</form>

	<ul class="grid gap-5">
		{#each notes as note (note.id)}
			{const author = $derived(members.find((member) => member.id === note.authorId))}
			<li class="flex gap-3" in:slide={{ duration: 180 }} out:fade={{ duration: 120 }}>
				{#if author}<MemberAvatar member={author} class="mt-0.5 size-7" />{/if}
				<div class="min-w-0">
					<p class="text-sm"><span class="font-medium">{author?.name ?? 'Somebody who left'}</span> <span class="text-muted-foreground">{formatRelative(note.date)}</span></p>
					<p class="mt-1 text-sm leading-relaxed whitespace-pre-line">{note.body}</p>
				</div>
			</li>
		{:else}
			<li class="text-muted-foreground text-sm">No notes yet.</li>
		{/each}
	</ul>
</div>
