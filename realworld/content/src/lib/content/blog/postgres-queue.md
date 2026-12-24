---
title: How far Postgres took us as a queue
description: Two years, 900 million deliveries a month, and one table. What worked, what we had to give up, and the number at which we moved on.
date: '2026-06-30'
author: Yuki Tanabe
tags: [engineering]
cover: postgres
---

There is advice that you should never use your database as a queue. There is newer advice that you should always start with it. We did, for two years, and stopped in spring. Both are right, and the interesting part is the number at which one turns into the other.

## The table

It was about as plain as it could be:

```sql title="deliveries.sql"
CREATE TABLE deliveries (
	id          uuid PRIMARY KEY,
	event_id    uuid NOT NULL REFERENCES events,
	endpoint_id uuid NOT NULL REFERENCES endpoints,
	state       text NOT NULL DEFAULT 'waiting',
	attempt     int  NOT NULL DEFAULT 0,
	due_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX deliveries_due ON deliveries (due_at) WHERE state = 'waiting';
```

The index is partial, and that is what makes the whole thing work. Nearly all rows are done. The index only holds the ones that are not, so it stays small however large the table gets.

Workers take their share with `SKIP LOCKED`, which steps over the rows that another worker is holding instead of waiting for them:

```sql title="take.sql" {5}
UPDATE deliveries SET state = 'sending', attempt = attempt + 1
WHERE id IN (
	SELECT id FROM deliveries
	WHERE state = 'waiting' AND due_at <= now()
	ORDER BY due_at LIMIT 100 FOR UPDATE SKIP LOCKED
)
RETURNING *;
```

## What we got for it

**One transaction.** An event and its deliveries were written together or not at all. With a separate queue you need an outbox for this, and an outbox is a queue in your database.

**Questions in SQL.** "Which customers have more than a thousand deliveries waiting?" is one line. We built half of our support tools on questions like it, and most of them took less than an hour.

**One thing to look after.** The backups, the monitoring and the person who knew how to upgrade it were there already.

For the first year we did nothing to it at all.

## Where it started to hurt

### Dead rows

Postgres does not change a row in place. It writes a new one and leaves the old for vacuum to clean up. A delivery changes its state at least twice, so each one leaves two dead rows, and in the index too.

At 300 million a month, autovacuum with its default settings fell behind on busy days. The index on due deliveries, which should have been a few megabytes, grew to four gigabytes, and taking a hundred rows went from 2 milliseconds to 90. This got us through the next six months:

```sql
ALTER TABLE deliveries SET (
	autovacuum_vacuum_scale_factor = 0.002,
	autovacuum_vacuum_cost_delay = 0,
	fillfactor = 70
);
```

With more room on each page, some updates can stay on the page they are on, and do not have to touch the indexes that they do not change.

### Deleting is as expensive as writing

We keep the history for 30 days, so every day we had to delete a day's worth of rows. That is as many writes again, and as many dead rows. Partitions solved it. With one for each day, deleting is dropping a table:

```sql
DROP TABLE deliveries_2026_02_14;
```

It takes milliseconds. If you do one thing on this list before you need it, do this one: turning a large table that is in use into a partitioned one is a week of careful work.

### Everybody waits for the slowest

The one that we could not tune away was fairness. `ORDER BY due_at` means that whoever sends the most gets the most. When a customer imported two million records on a Tuesday afternoon, everybody else waited behind them for eleven minutes.

You can work around this with a query for each customer, or with a column for the priority. We tried both. Each made taking rows slower and vacuum harder, and we ended up in the business of writing a scheduler in SQL.

## The number

For us it was about 900 million deliveries a month, or 350 a second on average and 4,000 at peak. The database could have done more. But by then a third of our time on call went to one table, and the next feature on the list, a queue for each endpoint, was one that a table is bad at.

The new engine keeps due deliveries in memory, partitioned by endpoint, with a replicated log below it. Postgres still has the events, the endpoints and the history, and is very good at it.

| | On Postgres | Now |
| --- | --- | --- |
| Time from due to sent, median | 140 ms | 9 ms |
| The same at the 99th percentile | 2.8 s | 61 ms |
| Longest wait behind somebody else | 11 min | none |
| Code that we wrote for it | 400 lines | 9,000 lines |

The last row is why I would do it the same way again. Those 400 lines carried us through two years in which we had more important things to find out, such as whether anybody wanted this.

## If you are choosing now

- Below a hundred deliveries a second, use the database that you have. You will not notice.
- Partition by day from the start. It is cheap now, and dear later.
- Watch the age of the oldest row that is due. It is the only number that your customers feel.
- When you find yourself writing `priority` into an index, it is time.
