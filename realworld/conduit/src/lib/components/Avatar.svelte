<script lang="ts">
	import { DEFAULT_AVATAR } from '#lib/constants.ts';

	interface Props {
		user: { username: string; image: string | null };
		class?: string;
		/** Next to a name that says the same */
		decorative?: boolean;
	}

	let { user, class: className, decorative = false }: Props = $props();
</script>

<img src={user.image || DEFAULT_AVATAR} class={className} alt={decorative ? '' : user.username} />
