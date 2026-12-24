---
title: Container queries changed how I name things
description: When a card no longer knows about the page around it, a whole family of class names has no reason to exist.
author: maya-lindqvist
date: 2026-12-03T14:05:00Z
tags: css, design, webdev
favorites: priya-raman, jonas-weber
---

I went looking for modifiers in our stylesheet last month: `card--sidebar`, `card--compact`, `card--full-width`. There were forty-one. Nearly all of them described *where* the component was, not *what* it was.

With a container query the component asks how much room it has and gets on with it:

```css
.card-wrapper {
	container-type: inline-size;
}

@container (min-width: 32rem) {
	.card {
		grid-template-columns: 12rem 1fr;
	}
}
```

Six modifiers survived, and they are all about meaning: a card is *featured*, or *archived*. The other thirty-five were layout leaking through a name.

The catch is that an element cannot query itself. You need a wrapper, and it took us a while to agree on who owns it. We settled on the parent, since it is the parent that decides how much room there is.
