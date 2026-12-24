<script lang="ts">
	import CreditCard from '@lucide/svelte/icons/credit-card';
	import TextField from '#lib/components/ui/TextField.svelte';

	let { errors }: { errors: Record<string, string> } = $props();

	let number = $state('');
	let expiry = $state('');
	let cvc = $state('');

	const digits = (value: string, max: number) => value.replace(/\D/g, '').slice(0, max);

	const brand = $derived(/^4/.test(number) ? 'Visa' : /^(5[1-5]|2[2-7])/.test(number) ? 'Mastercard' : /^3[47]/.test(number) ? 'American Express' : null);

	/** 4242424242424242 → 4242 4242 4242 4242 */
	function formatNumber(value: string) {
		return digits(value, 16).replace(/(.{4})(?=.)/g, '$1 ');
	}

	/** 0428 → 04 / 28, and 4 → 04 */
	function formatExpiry(value: string) {
		const plain = digits(value, 4).replace(/^([2-9])$/, '0$1');
		return plain.length > 2 ? `${plain.slice(0, 2)} / ${plain.slice(2)}` : plain;
	}
</script>

<div class="grid grid-cols-2 gap-5">
	<div class="relative col-span-2">
		<TextField
			label="Card number"
			name="cardNumber"
			inputmode="numeric"
			autocomplete="cc-number"
			placeholder="1234 1234 1234 1234"
			error={errors.cardNumber}
			bind:value={() => number, (value) => (number = formatNumber(value))}
		/>
		<span class="absolute top-0 right-0 flex items-center gap-1.5 text-sm text-muted">
			<CreditCard size={16} aria-hidden="true" />
			{brand ?? ''}
		</span>
	</div>
	<TextField
		label="Expires"
		name="expiry"
		inputmode="numeric"
		autocomplete="cc-exp"
		placeholder="MM / YY"
		error={errors.expiry}
		bind:value={() => expiry, (value) => (expiry = value.length < expiry.length ? value : formatExpiry(value))}
	/>
	<TextField
		label="Security code"
		name="cvc"
		inputmode="numeric"
		autocomplete="cc-csc"
		placeholder="CVC"
		error={errors.cvc}
		bind:value={() => cvc, (value) => (cvc = digits(value, 4))}
	/>
	<TextField label="Name on the card" name="cardName" autocomplete="cc-name" error={errors.cardName} class="col-span-2" />
</div>
