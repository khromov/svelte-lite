---
title: Backoff that does not make things worse
description: A retry schedule decides how long an outage lasts for the other side. Here is how we chose ours, with a calculator to try your own.
date: '2026-11-24'
author: Yuki Tanabe
tags: [delivery, engineering]
cover: backoff
---

<script>
	import BackoffCalculator from '#lib/components/blog/BackoffCalculator.svelte';
</script>

When an endpoint stops answering, a webhook sender has one decision to make: when to try again. It looks like a small one. But if you send for a few thousand products, your retries are a good part of the traffic that a struggling server sees, and they arrive at the moment when it can handle them least.

This post is about the schedule that we use, why it has the shape it has, and what we got wrong on the way.

## Retrying at once is almost never right

The first version of most webhook code has a loop in it:

```ts title="send.ts"
for (let attempt = 0; attempt < 3; attempt++) {
	const response = await fetch(endpoint.url, { method: 'POST', body });
	if (response.ok) return;
}
```

Three attempts within a second only help if the failure lasted less than a second. Some do: a connection that was reset, a load balancer that was swapping a server. Most do not. We looked at every failed delivery in March, 41 million of them, and asked how long it took until the same endpoint answered with a 2xx again.

| Time until it answered again | Share of failures |
| --- | --- |
| Under a second | 11% |
| Up to a minute | 27% |
| Up to an hour | 38% |
| Up to a day | 17% |
| Longer, or never | 7% |

Failures come in two kinds. There are hiccups, which a retry after a few seconds fixes, and there are outages, which take somebody to wake up, find the cause and deploy. A schedule has to serve both: a few attempts early, and then enough patience to outlast a weekend.

## Exponential, with a ceiling

Exponential backoff gives you that shape for free. Each delay is the one before it times a factor:

```ts title="backoff.ts" {5}
const BASE = 5; // seconds
const FACTOR = 3;
const CEILING = 24 * 60 * 60;

export const delay = (attempt: number) => Math.min(BASE * FACTOR ** attempt, CEILING);
```

With a base of five seconds and a factor of three, the second attempt is five seconds after the first, the fifth comes after a little more than three minutes, and the ninth after four and a half hours. The ceiling matters more than it seems. Without one, the last delays are longer than anybody's outage, and an endpoint that came back on Monday morning gets its events on Wednesday.

Try it with numbers of your own:

<BackoffCalculator attempts={9} />

The bars are on a logarithmic scale. On a linear one you would see the last delay and nothing else, which is a fair picture of where the time goes.

## Jitter is not optional

The part that we left out at first was randomness. Our reasoning was that failures happen at different times, so retries would too. They do not. An outage makes thousands of deliveries fail within the same few seconds, and with a fixed schedule they all come back within the same few seconds, again and again.

We saw it in the traces of a customer whose API fell over at 14:02. It recovered at 14:09, received four thousand requests at 14:11, and fell over again. The same happened at 14:38. Their graph looked like a heartbeat, and we were the heart.

Full jitter fixes this. Instead of waiting for the delay, wait for a random time between zero and the delay:

```ts title="backoff.ts"
const delay = (attempt: number) => Math.min(BASE * FACTOR ** attempt, CEILING); // [!del]
const delay = (attempt: number) => // [!add]
	Math.random() * Math.min(BASE * FACTOR ** attempt, CEILING); // [!add]
```

It feels wrong that an attempt may come right after the last one. In exchange the load is flat, and flat is what lets a server recover. The AWS architecture blog has the simulations if you would like to see it proven. We only needed the one graph.

:::note[What the calculator shows]
With full jitter switched on, each bar is the longest that the wait can be. On average it is half of that, so the whole schedule takes about half as long as the total at the bottom.
:::

## Listen to what the server says

A status code is information, and a schedule that ignores it is rude:

- `429` and `503` often come with `Retry-After`. If it asks for longer than our own delay, we wait for as long as it asks.
- `410 Gone` means that the endpoint was removed on purpose. We stop at once, disable it and tell its owner.
- Any other `4xx` is most likely a bug on the receiving side, such as a route that was renamed. Trying again in five seconds will not help, so we skip the early attempts and go straight to the hourly ones.
- A redirect counts as a failure. Following one would let anybody who controls the first address send your payload to a second.

## One queue for each endpoint

The last piece is not about time at all. If all deliveries share a queue, one slow endpoint fills the workers with requests that wait for their timeout, and everybody else's events sit behind them.

So each endpoint has a queue of its own, and a circuit breaker in front of it. After twenty failures in a row we stop trying to deliver new events there. They go to the back of the queue, and a single probe goes out on the schedule above. When a probe succeeds, we open up slowly: ten requests per second, then twenty, then forty. An endpoint that was down for a day comes back to a day of events, and the kindest thing to do is not to send it all in the first minute.

## What we settled on

Twelve attempts over three days, a factor of three, a ceiling of one day and full jitter. 98.6% of the deliveries that fail at first arrive in the end, and most of the others belong to endpoints that nobody runs any more.

If you build this yourself, start with the jitter. It is one call to `Math.random()`, and it does more for the people on the other side than everything else here together.
