---
title: Thin events, fat events and the one we send
description: How much should a webhook say? We went through the events of forty products to find out what holds up after five years.
date: '2026-02-10'
author: Mateus Rocha
tags: [api]
cover: payloads
---

When you add webhooks to a product, there is a moment when somebody has to decide what goes into them. It tends to be decided in an afternoon, and then customers write code against it and it stays that way for ten years.

I read the documentation of forty products that send webhooks, together with their changelogs, to see which decisions they came to regret. Here is what I took from it.

## Two schools

A **thin** event says that something happened, and leaves the rest to you:

```json
{
	"id": "evt_01HP2",
	"type": "invoice.paid",
	"data": { "invoice_id": "in_5521" }
}
```

A **fat** one brings everything along:

```json
{
	"id": "evt_01HP2",
	"type": "invoice.paid",
	"data": {
		"invoice": {
			"id": "in_5521",
			"status": "paid",
			"amount": 24000,
			"currency": "eur",
			"customer": { "id": "cus_8841", "name": "Harbourline", "email": "…" },
			"lines": [{ "description": "Main line, February", "amount": 24000 }]
		}
	}
}
```

Thin events are small, never out of date, and have nothing secret in them. But nobody can do anything with one alone. Each costs a request to your API, and if you send a million, a million requests come back within the same few minutes.

Fat events can be used right away, also by the tools that can not make a request in the middle, such as a spreadsheet or a no-code workflow. In return, each field is a promise. You have to keep it, and it may be out of date by the time it arrives.

## What people regretted

I went through the changelogs with a list of things to look for. Three came up again and again.

**Fields without an owner.** Eleven products had put an object from their database into the event as it was. Later they renamed a column, and broke their customers without knowing it. If the event is written by hand, in a schema of its own, a change to it is a decision.

**Personal data.** Nine had removed names or email addresses from their events, most of them in 2018. An event ends up in the logs of the receiver, in ours, in a queue and in a backup. An address that you send once is in six places.

**No version.** Fourteen had no way of changing anything. Some of them introduced a second webhook product next to the first, with "v2" in its name.

Nobody regretted that their events had too little in them. Adding a field is easy. It is removing one that takes two years and three emails.

## Where we ended up

For the events that Wayside sends about itself, and as a suggestion for yours, we go down the middle. The event has the fields that you need to decide *whether* you care, and a link for the rest:

```json title="endpoint.disabled"
{
	"id": "evt_01HP2Y7C",
	"type": "endpoint.disabled",
	"version": "2026-02-01",
	"occurred_at": "2026-02-09T16:20:31Z",
	"data": {
		"id": "ep_7Hq2",
		"version": 12,
		"customer": "cus_8841",
		"reason": "failing_for_3_days",
		"url": "https://api.wayside.example/v1/endpoints/ep_7Hq2"
	}
}
```

It comes down to a few rules:

1. **Say what the thing is, whose it is and how it is now.** A receiver should be able to route the event, or drop it, without asking.
2. **Leave out what is personal, secret or large.** For those there is the link, and the API behind it checks who is asking.
3. **Give the object a version.** It is what lets a receiver [ignore the late ones](/blog/ordering).
4. **Give the format a version too,** and let each endpoint stay on the one it was made for.
5. **Name events in the past tense.** `invoice.paid` is a fact. `invoice.pay` is an instruction, and sooner or later somebody will treat it as one.

## Check it before it goes out

A format is only as good as what makes sure of it. We keep a schema for each type next to the code that sends it, and a test that fails if the two disagree:

```ts title="events.test.ts"
import { schemas } from './schemas';
import { samples } from './samples';

test.each(Object.keys(schemas))('%s matches its schema', (type) => {
	expect(() => schemas[type].parse(samples[type])).not.toThrow();
});

test('no field is ever removed', () => {
	expect(fields(schemas)).toEqual(expect.arrayContaining(published_fields));
});
```

The second test is the one that has earned its keep. It has failed four times, and each time somebody was about to break a few hundred integrations in good faith.

## If you only have an afternoon

Start thin, with a type, an ID and a version. Then ask the first five customers what they do as soon as they have received it, and add the fields that save them the request. It is the one design meeting in which the answer comes from logs.
