---
title: Images are still the problem
description: We argue about kilobytes of script on a page with nine megabytes of photographs.
author: jonas-weber
date: 2026-09-09T11:15:00Z
tags: performance, css, webdev
favorites: priya-raman, aiko-tanaka
---

I am as guilty as anybody. I spent two days shaving 12 kB off a bundle, and that same week an editor uploaded a PNG of 4.3 MB for a picture shown at the size of a stamp.

There is a short checklist, and it has hardly changed in years:

1. Use a modern format. AVIF or WebP, with the tools you already have.
2. Send the size you show. `srcset` looks scary once and is the same every time after that.
3. Always write `width` and `height`, so that the page does not jump.
4. `loading="lazy"` for everything below the fold, and for *nothing* above it.

Then make it impossible to get wrong. We resize on upload now. The editors never see it, and that is the reason it works.
