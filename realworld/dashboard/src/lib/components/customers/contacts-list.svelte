<script lang="ts">
	import MailIcon from '@lucide/svelte/icons/mail';
	import PhoneIcon from '@lucide/svelte/icons/phone';
	import MemberAvatar from '#lib/components/app/member-avatar.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { Contact } from '#lib/types.js';

	let { contacts }: { contacts: Contact[] } = $props();
</script>

<ul class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
	{#each contacts as contact, i (contact.email)}
		<li>
			<Card.Root size="sm">
				<Card.Content class="flex-row gap-3">
					<MemberAvatar member={{ name: contact.name, hue: 60 + i * 110 }} class="size-10 text-xl" />
					<div class="min-w-0">
						<p class="flex items-center gap-2 font-medium">{contact.name}{#if contact.primary}<Badge variant="secondary">Primary</Badge>{/if}</p>
						<p class="text-muted-foreground">{contact.role}</p>
						<p class="mt-3 grid gap-1">
							<a href="mailto:{contact.email}" class="flex items-center gap-2 underline-offset-4 hover:underline"><MailIcon class="text-muted-foreground size-3.5" />{contact.email}</a>
							{#if contact.phone}<span class="flex items-center gap-2"><PhoneIcon class="text-muted-foreground size-3.5" />{contact.phone}</span>{/if}
						</p>
					</div>
				</Card.Content>
			</Card.Root>
		</li>
	{/each}
</ul>
