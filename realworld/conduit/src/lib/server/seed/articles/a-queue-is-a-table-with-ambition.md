---
title: A queue is a table with ambition
description: You may not need another service. You may need `skip locked`.
author: tomas-okafor
date: 2026-09-22T10:55:00Z
tags: databases, webdev, performance
favorites: jonas-weber
---

We were about to add a message broker to send about two thousand emails a day. Then somebody asked what it would do that a table could not.

```sql
select id, payload from jobs
where run_at <= now() and finished_at is null
order by run_at
limit 10
for update skip locked;
```

Several workers can run this at the same time and none of them gets a row that another one is busy with. If a worker dies, its transaction ends and the rows are free again.

There is a point where this stops being enough. We have been waiting for it for two years, and so far the table is fine.
