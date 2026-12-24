---
title: Type tests are tests too
description: If the types are part of what you publish, something should fail when they break.
author: elena-petrova
date: 2026-08-12T10:10:00Z
tags: testing, typescript
favorites: maya-lindqvist
---

We changed an internal helper, every test passed, and the next morning a team in another building could not compile. The function still did the right thing. It just returned `any`.

So now there is a file that is never run, only checked:

```ts
const result = parse('2026-08-12');

result satisfies Date | null;

// @ts-expect-error a number is not a date
parse(20260812);
```

The second half is the important one. It is easy to write types that accept what is right. What you want to know is that they still refuse what is wrong.
