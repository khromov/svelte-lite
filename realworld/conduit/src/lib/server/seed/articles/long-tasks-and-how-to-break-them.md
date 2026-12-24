---
title: Long tasks and how to break them
description: Sixteen milliseconds is not much. Fifty is a lot more than it sounds.
author: jonas-weber
date: 2026-08-04T09:25:00Z
tags: performance, javascript, typescript
favorites: maya-lindqvist, ben-achterberg
---

While a script runs, the page does nothing else. It does not scroll, it does not react, it does not blink the cursor. Anything over 50 ms is something that people can feel.

Our worst one was a filter over eight thousand rows, on every key press. Three things fixed it, in order of how much they helped:

- **Do less.** Nobody needs eight thousand rows. We show the first hundred and say how many there are.
- **Do it later.** The input has to update at once. The list may follow a moment after.
- **Do it in pieces.** A loop can give way in between:

```ts
for (const [i, row] of rows.entries()) {
	index(row);
	if (i % 500 === 0) await scheduler.yield();
}
```

We did not need a worker in the end. It is good to know that it is there.
