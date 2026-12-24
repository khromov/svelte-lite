---
title: JSON columns, three years later
description: We used one for everything we were not sure about. Here is which of those we regret.
author: tomas-okafor
date: 2026-11-23T09:05:00Z
tags: databases, javascript
favorites: maya-lindqvist, jonas-weber, ben-achterberg
---

In 2023 we added a column called `metadata` and told ourselves it was for things that did not matter. You can guess how that went.

**It was right for** the raw payload of a webhook, the settings of an integration we do not own, and a snapshot of what an order looked like when it was placed. All three are written once and read whole.

**It was wrong for** anything that turned up in a `where` clause. By the end we had eleven expression indexes on one column, which is a table that is embarrassed about being a table.

Moving a key into a real column took an afternoon each time: add the column, write to both, backfill, read from the new one, stop writing to the old. The hard part was finding out who else was reading it.
