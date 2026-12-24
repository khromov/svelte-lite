---
title: What I delete first in a legacy codebase
description: Before you refactor anything, make it smaller. A short list of things that are nearly always safe to remove.
author: maya-lindqvist
date: 2026-12-15T09:30:00Z
tags: javascript, webdev, career
favorites: tomas-okafor, sam-whitlock, elena-petrova
---

Every inherited project I have worked on had the same first problem: there was too much of it to read. So I no longer start with a refactoring plan. I start with the delete key.

Here is the order that has worked for me.

1. **Commented-out code.** It is in version control. Nobody will ever uncomment it.
2. **Feature flags that have been on for a year.** Each one is two applications sharing a file.
3. **Dependencies with one call site.** You would be surprised how often it is a function to pad a string.
4. **Tests that are skipped.** Either they matter and should run, or they do not and should go.

The point is not tidiness. Every line you remove is a line that cannot mislead the next person, and after a week of this I usually understand the system well enough to have opinions about the rest of it.

Do it in small commits with boring messages. When something does turn out to matter, you want to be able to bring back exactly that and nothing else.
