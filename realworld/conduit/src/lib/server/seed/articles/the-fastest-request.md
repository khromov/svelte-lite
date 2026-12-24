---
title: The fastest request
description: Is the one you do not make. The second fastest is the one you made earlier.
author: jonas-weber
date: 2026-11-27T08:35:00Z
tags: performance, webdev
favorites: tomas-okafor, maya-lindqvist
---

I spent October removing requests, and I wrote down why each of them had been there.

- Eleven were for icons that could have been one file.
- Six fetched something that was already in the HTML.
- Four were analytics, for three vendors, one of which we had stopped paying.
- One asked the server what time it was.

What remained was about a third. Most of what I did after that was moving things *earlier*: a font that the page is certain to need belongs in a `<link rel="preload">`, not in a stylesheet that has to be fetched and read before anybody knows about the font.
