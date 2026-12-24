<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import Button from '#lib/components/ui/Button.svelte';
	import SelectField from '#lib/components/ui/SelectField.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let sending = $state(false);

	const values: Record<string, string | undefined> = $derived({ ...data.contact, ...form?.values });
	const errors: Record<string, string> = $derived(form?.errors ?? {});
</script>

<svelte:head><title>Your details – Tind</title></svelte:head>

<form
	method="POST"
	novalidate
	{@attach enhance(({ formElement }) => {
		sending = true;
		return async ({ update }) => {
			await update();
			sending = false;
			await tick();
			formElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
		};
	})}
>
	<h1 class="text-2xl">Your details</h1>

	<div class="mt-6 grid grid-cols-6 gap-x-4 gap-y-5">
		<TextField
			label="Email"
			name="email"
			type="email"
			autocomplete="email"
			hint="For the confirmation and the tracking link"
			value={values.email ?? ''}
			error={errors.email}
			class="col-span-6"
		/>
		<label class="col-span-6 flex items-center gap-2.5 text-sm">
			<input type="checkbox" name="newsletter" checked={values.newsletter === 'on'} class="size-4 accent-pine" />
			Send me new products and repair tips, once a month
		</label>

		<h2 class="col-span-6 mt-4 text-lg">Delivery address</h2>
		<SelectField label="Country" name="country" autocomplete="country" options={data.countries} value={values.country ?? 'NO'} error={errors.country} class="col-span-6" />
		<TextField label="First name" name="firstName" autocomplete="given-name" value={values.firstName ?? ''} error={errors.firstName} class="col-span-6 sm:col-span-3" />
		<TextField label="Last name" name="lastName" autocomplete="family-name" value={values.lastName ?? ''} error={errors.lastName} class="col-span-6 sm:col-span-3" />
		<TextField label="Street and number" name="address" autocomplete="address-line1" value={values.address ?? ''} error={errors.address} class="col-span-6" />
		<TextField label="Apartment, floor (optional)" name="apartment" autocomplete="address-line2" value={values.apartment ?? ''} error={errors.apartment} class="col-span-6" />
		<TextField label="Postcode" name="postcode" autocomplete="postal-code" value={values.postcode ?? ''} error={errors.postcode} class="col-span-2" />
		<TextField label="City" name="city" autocomplete="address-level2" value={values.city ?? ''} error={errors.city} class="col-span-4" />
		<TextField
			label="Phone (optional)"
			name="phone"
			type="tel"
			autocomplete="tel"
			hint="Only for the courier"
			value={values.phone ?? ''}
			error={errors.phone}
			class="col-span-6"
		/>
	</div>

	<Button type="submit" size="lg" loading={sending} class="mt-8 w-full sm:w-auto">Continue to delivery</Button>
</form>
