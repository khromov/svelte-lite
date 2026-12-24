---
title: Your build step is a product
description: It has users, it has downtime, and nobody is responsible for it.
author: maya-lindqvist
date: 2026-07-30T11:35:00Z
tags: webdev, performance, productivity
favorites: jonas-weber
---

Our build took six minutes and everybody had an opinion about it, but nobody had an hour for it. What helped was to treat it like anything else we ship.

It got an owner. It got a number on the wall, the time from push to preview, and a limit for that number. When a change made the number worse, somebody had to say why that was worth it.

It is ninety seconds now. No single change did that. The largest was removing a type check that ran twice, and the runner-up was a plugin for a file format we had stopped using in the spring.
