---
title: Flaky is a bug report
description: The test that fails one time in fifty has found something. It is just not good at explaining it.
author: elena-petrova
date: 2026-11-30T16:05:00Z
tags: testing, productivity
favorites: maya-lindqvist, tomas-okafor, jonas-weber
---

We had a button in our pipeline that said *Retry*. Over a quarter it was pressed 1,140 times. We removed it.

For a fortnight that was very annoying. Then we started to read the failures, and about two thirds were what you would expect: tests that waited for a moment instead of waiting for something to happen.

The other third were real. A list that was sorted by date, and two things created in the same millisecond. A form that could be sent twice if you were quick. An animation that ended after the thing it animated was gone. Real people had run into all of these, and we had closed the tickets as *cannot reproduce*.
