---
description: What counts as delivered, when we try again, when we stop, and how to send something once more.
---

## What counts as delivered

A response with a status between 200 and 299, within 15 seconds. The body is stored but does not matter.

Everything else is a failure: another status, a redirect, a timeout, a certificate that has expired, a connection that is refused.

:::tip
Answer first and work later. A handler that puts the event on a queue of its own and returns `202` never runs into the timeout.
:::

## The schedule

| Attempt | After the one before | Since the first |
| --- | --- | --- |
| 2 | 5 seconds | 5 seconds |
| 3 | 15 seconds | 20 seconds |
| 4 | 45 seconds | 1 minute |
| 5 | 2 minutes | 3 minutes |
| 6 | 7 minutes | 10 minutes |
| 7 | 20 minutes | 30 minutes |
| 8 | 1 hour | 1½ hours |
| 9 | 3 hours | 4½ hours |
| 10 | 9 hours | 14 hours |
| 11 | 1 day | 38 hours |
| 12 | 1 day | 2½ days |

These are the longest that it can take. Each delay is a random time up to the one in the table, so that not everything comes back at once. Why this is so is a [post of its own](/blog/backoff-that-helps).

Some answers change the schedule:

- `Retry-After` on a `429` or `503` is respected, up to 24 hours.
- `410` ends all attempts, and disables the endpoint.
- Any other `4xx` skips to the eighth attempt.

On the Trunk plan you can set a schedule of your own for each endpoint.

## When an endpoint keeps failing

After 20 failures in a row we stop sending new events there, and only try one from time to time. When it gets through, the others follow, slowly at first. Nothing is dropped while this lasts.

After three days without a success the endpoint is disabled. You get the event `endpoint.disabled`, and the customer an email, if you have turned that on.

## Replay

Everything in the history can be sent again. One delivery:

```sh
wayside replay dlv_3Kx9
```

Or all that failed at one endpoint in a period:

```sh
wayside replay --endpoint ep_7Hq2 --failed --since 2026-11-20T09:00Z --until 2026-11-20T17:00Z
```

```text title="Output"
1,204 deliveries match. Replay them? (y/N) y
Sending at 50 per second. This takes about 24 seconds.
```

A replay has the same `webhook-id` as the original, so a receiver that keeps track of them ignores what it has already handled. If it should be handled again, use `--as-new`.

## Alerts

By default you get an email when an endpoint has failed for an hour. In the dashboard you can send alerts to Slack or PagerDuty instead, and choose which customers are worth waking up for.
