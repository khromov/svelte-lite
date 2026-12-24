---
title: Colour contrast is the easy part
description: A tool can measure it, so that is what gets fixed. Then the menu still cannot be opened with a keyboard.
author: priya-raman
date: 2026-12-05T08:10:00Z
tags: accessibility, design, css
favorites: maya-lindqvist, jonas-weber, elena-petrova
---

We passed every automated check. Then we invited Karin, who uses a screen reader every day, and she could not find the search field.

It had a contrast of 7:1. It also had no label, and it was opened by a `div` with a click handler.

Automated tools find about a third of the problems. That third is worth finding, and you should run them on every commit, but it is the third that a machine can see. The rest you find like this:

1. Put the mouse in a drawer and try to buy something.
2. Zoom to 200% and do it again.
3. Turn on the screen reader that came with your computer and listen to your own home page. All of it.

The third one takes about twenty minutes and is very unpleasant. I recommend it to everybody who approves designs.
