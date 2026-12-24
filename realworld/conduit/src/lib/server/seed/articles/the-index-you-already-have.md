---
title: The index you already have
description: Before you add another one, look at the order of the columns in the one that is there.
author: tomas-okafor
date: 2026-12-20T16:40:00Z
tags: databases, performance
favorites: jonas-weber, maya-lindqvist, elena-petrova
---

A colleague asked me to review a migration that added an index on `(status)`. The table already had one on `(status, created_at)`. The new one would have made every write slower and no read faster.

An index on several columns can be used for any prefix of them. `(a, b, c)` serves queries on `a`, on `a` and `b`, and on all three. It does not help with `b` alone, in the same way that a phone book does not help you find everybody called Anna.

So when a query is slow, I ask three questions before writing any SQL:

1. Which columns does it compare with `=`? Those come first.
2. Which one does it sort on, or compare with a range? That comes last.
3. Is there an index that is nearly right, that I could widen instead?

```sql
create index concurrently orders_customer_recent
	on orders (customer_id, status, created_at desc);
```

We dropped four indexes that week and added one. The table got smaller, and the slowest query in the dashboard went from 1.9 seconds to 14 milliseconds.
