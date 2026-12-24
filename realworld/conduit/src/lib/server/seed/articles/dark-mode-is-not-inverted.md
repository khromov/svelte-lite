---
title: Dark mode is not inverted
description: What we learned from getting it wrong twice.
author: priya-raman
date: 2026-10-11T17:45:00Z
tags: design, css
favorites: maya-lindqvist, aiko-tanaka, ben-achterberg
---

The first attempt swapped black and white. The text glowed, the shadows vanished, and the photographs looked like they were lit from below.

The second attempt had its own palette, chosen with care, for forty components. It lasted until the forty-first.

The third is built on roles. A surface is *raised* or it is not. Text is *primary* or *quiet*. Each role has a value in each theme, and components only ever use the role.

```css
:root {
	color-scheme: light dark;
	--surface: light-dark(#fff, #16181a);
	--raised: light-dark(#fff, #1f2225);
	--quiet: light-dark(#667, #99a);
}
```

Two details made most of the difference. In the dark, things that are closer are *lighter*, since a shadow has nothing to fall on. And pure white text on pure black is hard to read for longer than a paragraph; back both of them off a little.
