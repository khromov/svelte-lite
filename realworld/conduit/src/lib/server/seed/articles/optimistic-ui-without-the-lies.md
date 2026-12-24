---
title: Optimistic UI without the lies
description: An interface that answers before the server does feels wonderful, until it is wrong. Four rules that keep it honest.
author: maya-lindqvist
date: 2026-12-22T08:15:00Z
tags: svelte, javascript, webdev
favorites: tomas-okafor, priya-raman, jonas-weber, elena-petrova, sam-whitlock, ben-achterberg
---

The first version of our favourite button did the obvious thing. You clicked, a spinner appeared, the request went out, the response came back and the heart filled in. On the office network that took ninety milliseconds and nobody complained. On a train between Gothenburg and Stockholm it took four seconds, and people clicked it three times.

The usual answer is an *optimistic* update: change the interface as if the request had already succeeded, and send it in the background. It is a small change in the code and a large one in how the page feels. It is also a promise, and sooner or later the server will make you break it.

After two years of adding these to one product and removing a few of them again, we ended up with four rules.

## 1. Only predict what you already know

A favourite is a boolean and a counter. The browser knows both, so it can work out the next state without help. Posting a comment looks similar, but the server decides the id, the timestamp and whether the text is allowed at all. If the client has to invent data to draw the result, a disabled button and an honest *Posting…* is better.

A quick test: could you write the new state down on paper before the response arrives? If so, go ahead.

## 2. Keep the truth in one place

The bug that cost us most time was a page with two favourite buttons, one under the title and one at the end of the article. Each had its own copy of the state. Click one, and the other sat there unchanged until the next reload.

Derive the optimistic value from the server's data and let the next response overwrite it:

```js
let favorited = $derived(article.favorited);

function toggle() {
	favorited = !favorited;
}
```

A derived value that you can assign to is exactly what this needs. It follows the source, you can override it for a moment, and as soon as fresh data comes in, the override is gone. There is no effect that copies one variable to another and nothing to forget to reset.

## 3. Undo loudly

When the request fails, put the old value back **and say so**. A heart that quietly empties itself after two seconds looks like a bug, or worse, like the reader's own mistake.

- Put the old state back first, so that the page is right even if nobody reads the message.
- Say what happened next to the thing it happened to. A toast in the far corner is easy to miss.
- Offer the action again if trying again could help. If the session expired, offer to sign in instead.

## 4. Do not let requests race

Three quick clicks are three requests, and nothing guarantees that they arrive in the order they left. You can disable the button while one is on its way, abort the previous request, or send the state you want instead of the word "toggle". We do the first and the last. `favorited=true` can arrive twice without harm. `toggle` cannot.

> An optimistic interface is a bet. Make it when you know the odds, and pay up when you lose.

## When not to bother

We took the optimistic update out of three places: payments, deleting a project, and inviting a colleague. All of them are rare, all of them matter, and all of them leave people *wanting* to see that something really happened. A short wait is part of what makes such an action feel safe.

For everything else, the order of work that served us best was this:

1. Make the server fast. An optimistic update hides 200 ms well and 4 seconds badly.
2. Make the form work without JavaScript.
3. Add the optimistic update on top, in the few places where people click without thinking.

If you skip to the third step, you will build the first two later anyway, with less time and more bug reports.
