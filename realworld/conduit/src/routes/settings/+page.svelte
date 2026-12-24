<script lang="ts">
	import { enhance } from '$app/forms';
	import ListErrors from '#lib/components/ListErrors.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	/** What was sent and refused, or what is stored */
	const values = $derived(form?.values ?? data.user);
	let saving = $state(false);
</script>

<svelte:head>
	<title>Settings — Conduit</title>
</svelte:head>

<div class="settings-page">
	<div class="container page">
		<div class="row">
			<div class="col-md-6 offset-md-3 col-xs-12">
				<h1 class="text-xs-center">Your Settings</h1>

				<ListErrors errors={form?.errors} />

				<form
					method="POST"
					action="?/save"
					{@attach enhance(() => {
						saving = true;
						return async ({ update }) => {
							await update({ reset: false });
							saving = false;
						};
					})}
				>
					<fieldset disabled={saving}>
						<fieldset class="form-group">
							<input
								class="form-control"
								name="image"
								type="text"
								placeholder="URL of profile picture"
								aria-label="URL of profile picture"
								value={values.image ?? ''}
							/>
						</fieldset>
						<fieldset class="form-group">
							<input
								class="form-control form-control-lg"
								name="username"
								type="text"
								placeholder="Your Name"
								aria-label="Your Name"
								autocomplete="username"
								value={values.username}
							/>
						</fieldset>
						<fieldset class="form-group">
							<textarea
								class="form-control form-control-lg"
								name="bio"
								rows="8"
								placeholder="Short bio about you"
								aria-label="Short bio about you"
								value={values.bio ?? ''}
							></textarea>
						</fieldset>
						<fieldset class="form-group">
							<input
								class="form-control form-control-lg"
								name="email"
								type="text"
								placeholder="Email"
								aria-label="Email"
								autocomplete="email"
								value={values.email}
							/>
						</fieldset>
						<fieldset class="form-group">
							<input
								class="form-control form-control-lg"
								name="password"
								type="password"
								placeholder="New Password"
								aria-label="New Password"
								autocomplete="new-password"
							/>
						</fieldset>
						<button class="btn btn-lg btn-primary pull-xs-right">Update Settings</button>
					</fieldset>
				</form>
				<hr />
				<form method="POST" action="?/logout" {@attach enhance()}>
					<button class="btn btn-outline-danger">Or click here to logout.</button>
				</form>
			</div>
		</div>
	</div>
</div>
