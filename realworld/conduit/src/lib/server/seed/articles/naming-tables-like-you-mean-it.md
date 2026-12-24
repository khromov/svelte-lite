---
title: Naming tables like you mean it
description: Three rules, one exception, and a table called `data2`.
author: tomas-okafor
date: 2026-07-12T12:00:00Z
tags: databases, writing
favorites: nora-haddad, maya-lindqvist
---

The database will outlive the application. It will certainly outlive the framework. So the names in it are read by more people, for longer, than anything else you will write.

- Say what a row is: `order_line`, not `order_data`.
- Name a foreign key after its role: `approved_by`, not `user_id_2`.
- Write timestamps as what happened: `shipped_at` answers a question that `status_date` only raises.

The exception is a name everybody already uses. If the whole company says *booking*, do not call it `reservation` because it is more precise. You will spend years translating.
