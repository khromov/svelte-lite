---
title: The bug that only happened on Tuesdays
description: A true story about a cron job, a cache and a very patient customer.
author: elena-petrova
date: 2026-09-17T19:30:00Z
tags: testing, javascript
favorites: maya-lindqvist, lucas-moreau, ben-achterberg, tomas-okafor, sam-whitlock
---

The customer was very precise. *On Tuesdays*, he wrote, *the totals are wrong until lunch.*

We did what everybody does. We looked on a Wednesday, saw nothing, and asked him to clear his cache.

He wrote back the following Tuesday with a screenshot. And the one after that. In the fourth week I set an alarm, sat down at seven with a cup of tea, and there it was: every total was off by exactly one row.

A job ran on Monday nights and compacted the table. It took a little longer each month, and since August it had been finishing *after* the job that filled the cache. By lunch the cache expired, and all was well for six days.

The fix was one line. We sent him a cake. I think of him whenever I am about to write *cannot reproduce*.
