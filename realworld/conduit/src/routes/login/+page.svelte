<script lang="ts">
	import { enhance } from '$app/forms';
	import ListErrors from '#lib/components/ListErrors.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Sign in — Conduit</title>
	<meta name="description" content="Sign in to Conduit to write, comment and follow authors." />
</svelte:head>

<div class="auth-page">
	<div class="container page">
		<div class="row">
			<div class="col-md-6 offset-md-3 col-xs-12">
				<h1 class="text-xs-center">Sign in</h1>
				<p class="text-xs-center">
					<a href="/register">Need an account?</a>
				</p>

				<ListErrors errors={form?.errors} />

				<form method="POST" {@attach enhance()}>
					<fieldset class="form-group">
						<input
							class="form-control form-control-lg"
							name="email"
							type="email"
							placeholder="Email"
							aria-label="Email"
							autocomplete="email"
							required
							value={form?.email ?? ''}
						/>
					</fieldset>
					<fieldset class="form-group">
						<input
							class="form-control form-control-lg"
							name="password"
							type="password"
							placeholder="Password"
							aria-label="Password"
							autocomplete="current-password"
							required
						/>
					</fieldset>
					<button class="btn btn-lg btn-primary pull-xs-right">Sign in</button>
				</form>
			</div>
		</div>
	</div>
</div>
