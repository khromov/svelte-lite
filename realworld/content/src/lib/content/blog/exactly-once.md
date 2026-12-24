---
title: Exactly once is a promise you keep yourself
description: No sender can deliver a webhook exactly once. What it can do is make the second copy harmless, and the receiver has the smaller half of the work.
date: '2026-10-13'
author: Lotte Verhagen
tags: [delivery, api]
cover: exactly-once
---

About once a month somebody asks us whether Wayside delivers exactly once. The answer that sells is yes. The honest one is that nobody does, and that it matters less than you would think.

## Why it can not be done

Imagine that we send an event and the connection drops before the response arrives. Either the request never reached the server, or it did, was handled, and the answer got lost. From where we stand the two look the same.

There are two things that we can do. If we do not try again, some events never arrive. If we do, some arrive twice. This is the two generals problem, and no amount of engineering makes it go away. It only moves it to a place where you no longer look.

So every sender picks one, and for webhooks the choice is easy. An invoice that is marked as paid twice is a nuisance. One that is never marked as paid is a phone call. We deliver **at least once**.

## What the sender owes you

At least once is only bearable if you can tell a copy from an original. For that each event has an ID which stays the same however often it is sent:

```http
POST /hooks/billing HTTP/1.1
content-type: application/json
webhook-id: evt_01JAXK3V9QW2M8R7
webhook-timestamp: 1791885600
webhook-signature: v1,K5oZfzN95Z9UVu1EsfQmfVNQhnkZ2pj9o9NDN/H/pI4=
```

The ID belongs to the event and not to the attempt. This sounds obvious, but we have seen senders that put a new one on each retry, which makes it an ID for nothing.

## What you do with it

The receiver has to remember which IDs it has seen. The tempting way is to ask first:

```ts title="Do not do this"
const seen = await db.event.findUnique({ where: { id } });
if (seen) return new Response(null, { status: 200 });

await handle(event);
await db.event.create({ data: { id } });
```

Two copies that arrive at the same time both find nothing, and both get handled. It is rare enough to pass every test and common enough to happen in production within a week.

Let the database decide instead. Insert the ID first, in the same transaction as the work, and let a unique constraint turn away the second one:

```ts title="hooks/billing.ts" {3-6}
export async function receive(id: string, event: BillingEvent) {
	await db.transaction(async (tx) => {
		const { rowCount } = await tx.query(
			'INSERT INTO handled_events (id) VALUES ($1) ON CONFLICT DO NOTHING',
			[id]
		);
		if (rowCount === 0) return; // a copy

		await apply(tx, event);
	});
}
```

If `apply` throws, the transaction rolls back and takes the ID with it, so the retry gets another chance. If the server dies after the commit and before it answers, the retry finds the ID and does nothing. That is as close to exactly once as it gets, and it is ten lines.

### When the work is not in your database

The trick depends on the ID and the work being in one transaction. Sending an email or charging a card is not. For those you have two options:

1. Pass the ID on. Payment providers and most email services take an idempotency key, and `webhook-id` is a good one.
2. Write down what is to be done in the transaction, in a table of tasks, and do it afterwards. It is still at least once, but now the copies are yours, and you know where to look for them.

## Better still, make copies boring

There is a kind of handler that does not need any of this, because running it twice gives the same result as running it once:

```ts
// twice as much for every copy
account.credits += event.data.credits;

// the same, however often it runs
account.plan = event.data.plan;
```

If your events describe the state of a thing and not a change to it, most handlers come out like the second. When somebody asks us to review their events, that is the first thing we look at. An event that says "the balance is now 40" is worth ten that say "add 5".

## How long to remember

You do not have to keep the IDs for ever. We stop trying after three days, so a copy can not be older than that unless somebody replays it by hand. Keep them for a week and delete the rest at night:

```sql
DELETE FROM handled_events WHERE received_at < now() - interval '7 days';
```

:::tip
A replay from our dashboard keeps the ID of the original. If you replay an event *because* your handler had a bug, remove its ID first, or use **Send as new**, which gives it a fresh one.
:::

## So, do you deliver exactly once?

We deliver at least once, with an ID that lets you handle it exactly once. When a vendor says that they do more than that, ask them what happens if the connection drops before the response. There are only two answers, and it is good to know which one you are buying.
