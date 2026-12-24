<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Button from './Button.svelte';

	const id = $props.id();

	let pending = $state(false);
	let message = $state<string>();
	let failed = $state(false);
</script>

<!--
	The form is on every page, and most of those are prerendered and cannot have actions. Without
	JavaScript it goes to /newsletter, which shows the same result.
-->
<form
	method="POST"
	action={resolve('newsletter')}
	{@attach enhance<{ message: string }, { message: string }>(() => {
		pending = true;
		return async ({ result, formElement }) => {
			pending = false;
			failed = result.type !== 'success';
			message =
				result.type === 'success' || result.type === 'failure'
					? result.data?.message
					: 'That did not work. Please try again in a minute.';
			if (!failed) formElement.reset();
		};
	})}
>
	<label for="{id}-email">One email a month: what we built and what broke</label>
	<div class="row">
		<input
			id="{id}-email"
			name="email"
			type="email"
			placeholder="you@company.com"
			autocomplete="email"
			required
			aria-describedby="{id}-message"
			aria-invalid={failed || undefined}
		/>
		<Button type="submit" variant="amber" disabled={pending}>
			{pending ? 'Signing up…' : 'Sign up'}
		</Button>
	</div>
	<p id="{id}-message" class={['message', { failed }]} role="status">{message}</p>
</form>

<style>
	label {
		display: block;
		margin-bottom: 0.625rem;
		font-weight: 600;
	}

	.row {
		display: flex;
		gap: 0.5rem;
	}

	input {
		flex: 1;
		min-width: 0;
		padding: 0.75rem 0.875rem 0.625rem;
		border: 2px solid var(--on-sign-soft);
		border-radius: var(--radius);
		background: var(--sign-deep);
		color: var(--on-sign);
	}

	input::placeholder {
		color: var(--on-sign-soft);
		opacity: 0.75;
	}

	.message {
		min-height: 1.6em;
		margin-top: 0.5rem;
	}

	.failed {
		color: var(--amber);
	}
</style>
