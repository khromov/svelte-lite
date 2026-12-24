---
title: What happened on 17 September
description: For 52 minutes we took events in and sent nothing out. This is the timeline, the cause, and what is different now.
date: '2026-09-21'
author: Brónagh Kelly
tags: [incidents]
cover: incident
---

On Thursday 17 September 2026, between 09:14 and 10:06 UTC, Wayside accepted events but did not deliver any in the EU region. No event was lost. 6.2 million deliveries were late, by 31 minutes on average and by 74 at most.

If your product depends on webhooks arriving within seconds, that was a bad morning, and it was our doing. We are sorry. Below is what happened, as exactly as we can tell it.

## Timeline

All times are in UTC.

| Time | What happened |
| --- | --- |
| 09:02 | A deploy of the scheduler begins, with a new index on the table of due deliveries |
| 09:14 | The last replica of the scheduler restarts. Deliveries stop |
| 09:17 | An alert for the age of the oldest due delivery pages the engineer on call |
| 09:26 | We roll the deploy back. Nothing changes |
| 09:41 | We find that every scheduler waits for the same lock |
| 09:58 | We end the session that holds it |
| 10:06 | Deliveries start again, at a quarter of the normal rate |
| 10:51 | The backlog is empty |

## The cause

The scheduler looks for deliveries that are due and hands them to workers. Several run at once, so each takes its share with `FOR UPDATE SKIP LOCKED`:

```sql title="due.sql"
SELECT id, endpoint_id
FROM deliveries
WHERE due_at <= now() AND state = 'waiting'
ORDER BY due_at
LIMIT 500
FOR UPDATE SKIP LOCKED;
```

The deploy added an index to make this faster. Our migrations create indexes with `CONCURRENTLY`, which does not block writes. It does have to wait for every transaction that is older than itself, though, and there was one: a session of our own reporting tool, opened at 07:40 and left idle in the middle of a transaction.

That alone would have been harmless. But the new version of the scheduler takes an advisory lock when it starts, so that only one of them repairs what a crash may have left behind:

```ts title="scheduler/start.ts" {2}
await db.transaction(async (tx) => {
	await tx.execute(sql`SELECT pg_advisory_xact_lock(${REPAIR})`);
	await repair_orphans(tx);
});
```

`repair_orphans` needs a lock on the table that conflicted with the index build. So the first scheduler held the advisory lock and waited for the index, the index waited for the reporting session, and all the other schedulers waited for the first one. Rolling back did not help, because the version before took the same advisory lock.

Three things in a row, each of them reasonable, and each written by somebody who did not know about the other two.

## Why it took 44 minutes to find

The alert was quick. We were not. The dashboards of the database showed low load, no slow queries and plenty of free connections, which is what a database looks like when everybody waits. We read that as health and went looking at the network.

What found it in the end was one query that should have been the first:

```sql
SELECT pid, state, wait_event_type, now() - xact_start AS age, left(query, 60)
FROM pg_stat_activity
WHERE state <> 'idle'
ORDER BY xact_start;
```

:::warning[If you run Postgres]
Set `idle_in_transaction_session_timeout`. Its default is to wait for ever, and a forgotten session is enough to stop a system that has nothing to do with it.
:::

## What went right

Events kept arriving. The service that takes them in shares no database with the scheduler, for exactly this reason, and answered in 11 milliseconds all morning.

The backlog did not turn into a second outage. We opened up in steps, each endpoint had its own limit, and we have not found any that fell over because of us.

## What we have changed

- Sessions that are idle in a transaction end after 60 seconds, on every database that we run. The reporting tool now reads from a replica.
- The scheduler starts working first and repairs later, in the background, and gives up on the lock after two seconds.
- The page for the engineer on call starts with a list of what is waiting for what, above the graphs of load.
- A deploy of the scheduler stops by itself if the age of the oldest due delivery grows while it is running.

One thing is still to do. The scheduler ought to be able to run from the other region when its own is stuck, and it can not yet. We plan to have this by the end of the year, and will write about it when we do.

If you were affected and would like to know which of your events were late, the delivery log has them under **Delayed**, and you can export the list. For anything else, write to us, and one of the people in this timeline will answer.
