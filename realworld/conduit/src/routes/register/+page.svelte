<script lang="ts">
	import { enhance } from '$app/forms';
	import ListErrors from '#lib/components/ListErrors.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Sign up — Conduit</title>
	<meta name="description" content="Create an account on Conduit and share your knowledge." />
</svelte:head>

<div class="auth-page">
	<div class="container page">
		<div class="row">
			<div class="col-md-6 offset-md-3 col-xs-12">
				<h1 class="text-xs-center">Sign up</h1>
				<p class="text-xs-center">
					<a href="/login">Have an account?</a>
				</p>

				<ListErrors errors={form?.errors} />

				<form method="POST" {@attach enhance()}>
					<fieldset class="form-group">
						<input
							class="form-control form-control-lg"
							name="username"
							type="text"
							placeholder="Username"
							aria-label="Username"
							autocomplete="username"
							required
							value={form?.username ?? ''}
						/>
					</fieldset>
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
							autocomplete="new-password"
							required
						/>
					</fieldset>
					<button class="btn btn-lg btn-primary pull-xs-right">Sign up</button>
				</form>
			</div>
		</div>
	</div>
</div>
