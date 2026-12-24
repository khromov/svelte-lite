---
title: Debugging with a notebook
description: The most useful tool in my last bug hunt was a pencil.
author: maya-lindqvist
date: 2026-10-02T06:50:00Z
tags: productivity, javascript
favorites: nora-haddad, elena-petrova, lucas-moreau
---

The bug appeared once in every few hundred page loads, and only in production. After two days of adding log lines I noticed that I had tested the same idea three times.

So I took out a notebook and drew three columns: *what I think*, *how I would know*, *what happened*. It felt slow. It took an hour and a half to find the problem from there.

Writing a guess down does something that thinking it does not. It has to be specific enough to fit on a line, and once it is crossed out, it stays crossed out.

The bug, for the curious: two tabs, one of them restored from the back/forward cache, sharing a counter in local storage.
