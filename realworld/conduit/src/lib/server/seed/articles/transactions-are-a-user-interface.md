---
title: Transactions are a user interface
description: Whatever you wrap in one is what your users will experience as a single thing that happened.
author: tomas-okafor
date: 2026-12-08T13:15:00Z
tags: databases, webdev
favorites: maya-lindqvist
---

We tend to talk about transactions as a technical safety net. I find it more useful to think of them as a promise to a person. *You paid and you have a ticket* is one thing. If it can come apart, somebody will be at a gate with a receipt and no seat.

Seen that way, the question of where a transaction starts and ends is not one for the database team. It is a question of what the product says has happened.

It also tells you what to leave out. The confirmation email is not part of the promise. If it is inside the transaction, then a slow mail server is holding a lock on your seats.
