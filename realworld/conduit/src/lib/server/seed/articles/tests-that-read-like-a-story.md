---
title: Tests that read like a story
description: If I have to scroll up to understand an assertion, the test is not finished.
author: elena-petrova
date: 2026-12-14T12:50:00Z
tags: testing, writing, typescript
favorites: maya-lindqvist, nora-haddad, sam-whitlock
---

A test has one reader, and that reader is having a bad day. Something is red, they did not write this, and they want to know what it was supposed to do.

So I write tests from the end. First the assertion, then the action that leads to it, then as little as possible of what has to exist beforehand.

```ts
test('a cancelled booking frees the seat', async () => {
	const flight = await aFlight({ seats: 1 });
	const booking = await flight.book();

	await booking.cancel();

	expect(await flight.freeSeats()).toBe(1);
});
```

There is no `beforeEach` above this and no shared fixture. Yes, `aFlight` is repeated in twenty tests. I have never lost an afternoon to that. I have lost several to a fixture that somebody changed for the test next door.
