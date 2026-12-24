---
title: The hover state nobody sees
description: More than half of our visitors have no pointer to hover with. We designed for them last.
author: priya-raman
date: 2026-11-16T14:30:00Z
tags: design, accessibility, css
favorites: maya-lindqvist
---

I went through our component library and counted the information that is only shown on hover. Dates. Prices, in one case. The delete button.

It is a comfortable place to put things, because the page stays clean in the mock-up. On a phone it is the same as leaving them out.

We have a rule now that hover may *emphasise* but never *reveal*. If something is important enough to show when a mouse happens to pass over it, it is important enough to show. If the page then feels crowded, that is worth knowing, and hiding the crowd behind a pointer would not have fixed it.
