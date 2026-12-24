---
title: What not to mock
description: A mock is a guess about how something behaves. Guess only when you have to.
author: elena-petrova
date: 2026-10-15T08:00:00Z
tags: testing, javascript, databases
favorites: tomas-okafor
---

Our tests passed, and the deployment failed, because the mock of the database accepted a query that the database did not.

I am not against mocks. I use them for things that cost money, take minutes, or belong to somebody else. But a database starts in a second these days, and so does a browser. Every mock you remove is a sentence you no longer have to say: *it worked in the tests*.

A decent rule of thumb is to replace what you do not control and use what you do. The payment provider is a mock. The database, the file system and the clock on the wall are real, except that I have been known to stop the clock.
