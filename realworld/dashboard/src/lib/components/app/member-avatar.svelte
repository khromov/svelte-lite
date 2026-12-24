<script lang="ts">
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import { initials } from '#lib/format.js';
	import type { Member } from '#lib/types.js';
	import { cn } from '#lib/utils.js';

	let { member, class: className }: { member: Pick<Member, 'name' | 'hue'>; class?: string } = $props();
</script>

<Avatar.Root class={cn('size-6', className)}>
	<Avatar.Fallback
		class="text-[0.65em] font-semibold text-[oklch(0.35_0.09_var(--hue))] dark:text-[oklch(0.9_0.06_var(--hue))] bg-[oklch(0.91_0.05_var(--hue))] dark:bg-[oklch(0.38_0.07_var(--hue))]"
		style="--hue: {member.hue}"
	>
		{initials(member.name)}
	</Avatar.Fallback>
</Avatar.Root>
