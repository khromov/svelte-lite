<script lang="ts">
	import { money } from '#lib/format.ts';
	import type { Discount, Totals } from '#lib/types.ts';

	let { totals, discount }: { totals: Totals; discount: Discount | null } = $props();
</script>

<dl class="space-y-2 text-sm">
	<div class="flex justify-between"><dt class="text-muted">Subtotal</dt><dd>{money(totals.subtotal)}</dd></div>
	{#if discount && totals.discount > 0}
		<div class="flex justify-between text-pine"><dt>Discount ({discount.code})</dt><dd>−{money(totals.discount)}</dd></div>
	{/if}
	<div class="flex justify-between"><dt class="text-muted">Delivery</dt><dd>{totals.shipping ? money(totals.shipping) : 'Free'}</dd></div>
	<div class="flex items-baseline justify-between border-t border-line pt-3 text-lg font-bold">
		<dt>Total</dt>
		<dd data-testid="total">{money(totals.total)}</dd>
	</div>
	<div class="flex justify-between text-xs text-muted"><dt>Including VAT</dt><dd>{money(totals.vat)}</dd></div>
</dl>
