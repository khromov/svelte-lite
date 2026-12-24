<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { INVOICE_STATUSES, STATUSES } from '#lib/labels.js';
	import type { CustomerStatus, InvoiceStatus } from '#lib/types.js';

	let { status }: { status: CustomerStatus | InvoiceStatus } = $props();

	const dots: Record<CustomerStatus | InvoiceStatus, string> = {
		active: 'bg-chart-3',
		paid: 'bg-chart-3',
		trial: 'bg-chart-1',
		open: 'bg-chart-1',
		past_due: 'bg-destructive',
		overdue: 'bg-destructive',
		churned: 'bg-muted-foreground'
	};
</script>

<Badge variant="outline" class="gap-1.5 font-normal">
	<span class={['size-1.5 rounded-full', dots[status]]}></span>
	{{ ...STATUSES, ...INVOICE_STATUSES }[status]}
</Badge>
