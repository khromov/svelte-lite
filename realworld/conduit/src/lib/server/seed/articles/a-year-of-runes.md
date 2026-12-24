---
title: A year of runes
description: What got better, what got longer, and the one habit I had to unlearn.
author: maya-lindqvist
date: 2026-11-04T10:00:00Z
tags: svelte, javascript
favorites: jonas-weber, ben-achterberg, elena-petrova
---

We moved the last component over in November of last year, so this is a good time to look back.

**What got better.** Moving logic out of a component used to mean rewriting it as a store. Now it means cutting and pasting it into a file. That sounds minor. It changed how often we do it.

**What got longer.** Props. `let { title, items = [], onselect } = $props()` with a type next to it is more text than before. I have come to like that all of it is in one place, but a tiny component is no longer three lines.

**What I had to unlearn.** Effects. In the first months I reached for `$effect` whenever one value had to follow another, and almost every one of those was a `$derived` in disguise. Our rule now is that an effect needs a reason that is outside the component: a canvas, a timer, a library that does not know about us.

We counted at the end. The codebase has 312 deriveds and 19 effects, and of those I still suspect four.
