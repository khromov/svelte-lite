---
description: The four things that Wayside keeps track of, and the way an event takes through them.
---

Wayside sends webhooks for you. Your backend tells it that something happened, and Wayside finds out who wants to know, signs a request for each of them, sends it, tries again if it has to, and writes down what came of it.

You need it if your product has customers whose software reacts to yours. If you want to *receive* webhooks from others, this is the wrong tool.

## The four things to know

| | What it is | Example |
| --- | --- | --- |
| **Event** | Something that happened, with a type and data | `invoice.paid` |
| **Customer** | One of your customers, who owns endpoints | `cus_8841` |
| **Endpoint** | A URL that wants to receive some of the events | `https://api.example.com/hooks` |
| **Delivery** | One event on its way to one endpoint, with all of its attempts | `dlv_3Kx9` |

An event for a customer with three endpoints makes three deliveries. They have nothing to do with each other: one can arrive at once while another is on its fifth attempt.

## The way of an event

1. You call the API. Once we have answered with `202`, the event is stored in three zones.
2. We look up the endpoints of the customer, and apply their [routing rules](/docs/routing-rules).
3. Each delivery is [signed](/docs/verifying-signatures) with the secret of its endpoint and sent.
4. A `2xx` within 15 seconds ends it. Anything else puts it on the [retry schedule](/docs/retries-and-replay).
5. Every attempt is kept, with the request and the response, for as long as your plan says.

## What we promise

- **At least once.** An event can arrive twice, for example when the response is lost on the way. The header `webhook-id` tells you, and [this post](/blog/exactly-once) says what to do with it.
- **In no particular order**, unless you ask for it with `order_by`.
- **Not altered.** What you put into `data` is what arrives, byte for byte, unless a rule changes it.

:::note[Regions]
Events are stored and sent in the region of your project, which you choose when you create it: `eu-central` or `us-east`. It can not be changed later.
:::

## Where to go from here

The [quickstart](/docs/quickstart) takes about five minutes and ends with an event on your screen. If you are moving from webhooks of your own, read about [signatures](/docs/verifying-signatures#keep-your-own-format) first.
