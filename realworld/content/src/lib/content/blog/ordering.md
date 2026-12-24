---
title: You probably do not want ordered webhooks
description: Order is the feature that everybody asks for in the first call. What they need is nearly always something cheaper.
date: '2026-05-19'
author: Lotte Verhagen
tags: [delivery, api]
cover: ordering
---

"And they arrive in order?" is a fair thing to ask. If a subscription is created and then cancelled, it would be good to hear about it in that order. We do offer ordered delivery, and we try to talk most people out of it. This is what we tell them.

## What order costs

To deliver in order, a sender must not start on the second event until the first has been accepted. That has two consequences.

The first is speed. If an endpoint takes 200 milliseconds to answer, an ordered stream carries five events a second, however many servers there are on either side.

The second is worse. If one event can not be delivered, nothing behind it can be. One payload that makes the handler throw stops everything until somebody has a look, and with a backoff of hours that is a long time. In the jargon this is a poison message. In the support inbox it is "we have not received anything since Friday".

## The order of what, exactly?

Nobody needs all of their events in order. An invoice of one customer has nothing to do with the login of another. What people mean is that the events *about the same thing* should be in order.

That helps a lot. If you tell us what the thing is, we keep one queue for each, and a stuck one only holds up itself:

```ts {4}
await wayside.events.send({
	type: 'subscription.updated',
	customer: 'cus_8841',
	order_by: subscription.id,
	data: subscription
});
```

It is still not free. A subscription that is stuck is still stuck, and the receiver has to handle one at a time as well: a handler that puts the event on a queue with ten workers has thrown the order away again, and many do.

## What works without it

### Send the state and its version

Most of the time the receiver wants to know how things are now. So put the whole object in the event, with a number that grows each time it changes:

```json
{
	"type": "subscription.updated",
	"data": {
		"id": "sub_20419",
		"version": 7,
		"status": "cancelled",
		"plan": "main"
	}
}
```

The receiver keeps whatever is newest, and what arrives late is ignored:

```sql {5}
INSERT INTO subscriptions (id, version, status, plan)
VALUES ($1, $2, $3, $4)
ON CONFLICT (id) DO UPDATE
SET version = excluded.version, status = excluded.status, plan = excluded.plan
WHERE subscriptions.version < excluded.version;
```

Events can now arrive in any order, twice, or in parallel, and the table is right in the end. Even when one goes missing altogether, the next one repairs it. Order can not do that for you.

:::tip
Use a counter and not a timestamp. Two changes in the same millisecond do happen, and clocks go backwards.
:::

### Send a hint and let them ask

The other way is to send nothing but the ID, and let the receiver fetch the current state. Whatever order the hints come in, the answer is always the latest. It costs a request to your API for each event, so it suits things that change a few times a day.

### Treat created and updated the same

A surprising number of bugs with order come down to an update that arrives before the creation, and a handler that does not find what it should update. If both do an upsert, there is nothing to find.

## When you do want it

There are cases where every step matters and not just the last:

- A ledger, where the balance after each entry is part of the record.
- A log for auditors, who want to know what happened when.
- A chat, where people notice.

If yours is one, use `order_by` with the narrowest key that works, make the handler quick, and set `on_stuck` to decide what happens when an event has failed for too long. The default is to put it aside, tell you, and go on with the next.

For everybody else there is the version number. It is one column, it was a good idea in 1978, and it is still the cheapest thing in distributed systems.
