---
title: Measure on the phone in the drawer
description: Your laptop is a wonderful machine, and it is lying to you.
author: jonas-weber
date: 2026-12-17T10:20:00Z
tags: performance, webdev, javascript
favorites: maya-lindqvist, tomas-okafor, elena-petrova, ben-achterberg
---

I keep a phone from 2019 in my desk. It cost 160 euros when it was new, and there are a great many like it out there. Whenever somebody says that a page is fast, I take it out.

On my laptop our product page was interactive in 0.6 seconds. On the phone it was 7.1. The network was the same. What differed was the time it took to *parse and run* a megabyte of JavaScript, and no amount of caching helps with that.

| | Laptop | Phone |
| --- | ---: | ---: |
| Download | 0.3 s | 0.4 s |
| Parse and run | 0.2 s | 5.8 s |
| Interactive | 0.6 s | 7.1 s |

We got it down to 2.4 seconds in three weeks. Nothing clever: a carousel, a date library and a chat widget that loaded on every page and was used on one.

Buy the phone. It is the cheapest performance tool there is.
