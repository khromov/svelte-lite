---
description: What is in an event, how to register endpoints, and how to be sure that nothing is lost on the way to us.
---

An event has a type, a customer and data. Everything else is optional:

```ts
await wayside.events.send({
	type: 'invoice.paid',
	customer: 'cus_8841',
	data: invoice,

	// optional
	id: `invoice-paid-${invoice.id}`,
	order_by: invoice.subscription_id,
	occurred_at: invoice.paid_at
});
```

## Fields

| Field | Type | What it does |
| --- | --- | --- |
| `type` | string | Lower case, with dots, such as `invoice.paid`. Up to 128 characters |
| `customer` | string | Your ID of the customer. It does not have to exist: the first event creates it |
| `data` | object | Up to 256 kB of JSON |
| `id` | string | Makes the call idempotent, see below |
| `order_by` | string | Events with the same value are delivered one after the other |
| `occurred_at` | date | When it happened, if that is not now |

## Endpoints

An endpoint belongs to a customer and says which types it wants. Most products let their customers do this in the portal. To do it from your own settings page, use the API:

```ts
const endpoint = await wayside.endpoints.create({
	customer: 'cus_8841',
	url: 'https://api.example.com/hooks',
	types: ['invoice.*', 'subscription.cancelled']
});

// show this once, and do not store it
console.log(endpoint.secret);
```

A `*` stands for one part of the type or more. Without `types` the endpoint receives everything.

## Do not lose an event on the way to us

There is a gap between your database and our API. If your server crashes after it has committed the payment and before it has sent the event, nobody will ever hear about it.

For events that matter, write them to a table in the same transaction, and send them from there:

```ts title="outbox.ts" {4}
await db.transaction(async (tx) => {
	await tx.invoices.update(invoice.id, { status: 'paid' });

	await tx.outbox.insert({ id: `invoice-paid-${invoice.id}`, type: 'invoice.paid', data: invoice });
});
```

A job then reads the table, sends what it finds and deletes it. If it crashes in between, it sends some of them twice, and that is what the `id` is for: we ignore a second event with the same one for 24 hours, and answer with the first.

:::note
The SDKs try again by themselves if we do not answer, for up to ten minutes. This covers a problem on our side, or in the network, but not a crash on yours.
:::

## Many at once

`send_many` takes up to 1,000 events in a call. They are accepted one by one, so look at the result:

```ts
const results = await wayside.events.send_many(events);
const refused = results.filter((result) => result.error);
```

## Test events

`wayside.events.send({ ..., test: true })` goes through everything that a real one does, and is marked with the header `webhook-test: true`. It does not count towards your plan.
