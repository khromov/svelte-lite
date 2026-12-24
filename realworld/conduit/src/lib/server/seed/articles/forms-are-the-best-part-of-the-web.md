---
title: Forms are the best part of the web
description: They validate, they submit, they work before your JavaScript has loaded. Then we replace them with a div.
author: maya-lindqvist
date: 2026-11-20T07:45:00Z
tags: webdev, svelte, accessibility
favorites: priya-raman, nora-haddad, ben-achterberg, tomas-okafor
---

There is an element that collects input, checks it, serialises it, sends it, shows progress in the browser's own interface and works with every assistive technology ever made. It is older than most of the people who avoid it.

I rebuilt our sign-up page around a plain `<form>` this autumn. What went away:

- a state object with a key per field
- a function that built JSON out of that object
- a `loading` flag that was wrong in two of the five error cases
- an event handler for the Enter key

What came back for free was autofill, password managers, and the page working on the hotel wifi that never finished loading our bundle.

JavaScript still has a job here. It keeps the page from reloading, puts the errors next to the fields and moves focus to the first one. But all of that is an improvement to something that already works, and it shows.
