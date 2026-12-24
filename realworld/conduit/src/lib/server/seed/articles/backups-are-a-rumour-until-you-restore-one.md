---
title: Backups are a rumour until you restore one
description: We had four years of nightly dumps. The first restore took nine attempts.
author: tomas-okafor
date: 2026-10-27T07:20:00Z
tags: databases, testing
favorites: elena-petrova, sam-whitlock, maya-lindqvist, jonas-weber
---

Nothing had gone wrong. That is the point. We picked a quiet Tuesday, took last night's backup, and tried to turn it into a working system on an empty machine.

Attempt one failed on an extension that was not installed. Attempts two to five were about roles. Attempt six ran out of disk. Attempt eight worked, and then we noticed that the backup did not include the uploads.

We do this every month now, and the machine does it by itself. It restores the latest backup, runs a handful of queries whose answers we know, and posts the time it took. The time matters: when somebody asks how long you will be down, *about fifty minutes* is a much better answer than *we have backups*.
