---
description: All the commands of the wayside tool, with the options that you will need most often.
---

Install it as described in the [quickstart](/docs/quickstart#install-the-command-line-tool). `wayside help <command>` has the rest.

## Options for all commands

| Option | What it does |
| --- | --- |
| `--project <name>` | Uses another project than the one in `wayside.yaml` |
| `--live` | Uses production. Without it, everything happens in the test project |
| `--json` | Prints JSON, one object in each line, for other programs |

## wayside listen

Makes a temporary endpoint and forwards what it receives to your machine.

```sh
wayside listen --customer cus_test --types 'invoice.*' --forward http://localhost:3000/hooks
```

It goes away when you stop it. With `--keep` the endpoint stays, and collects events until you come back.

## wayside send

Sends an event from the command line.

```sh
wayside send invoice.paid --customer cus_test --data '{"id":"in_5521"}'
```

`--data @file.json` reads the data from a file, and `--data -` from the standard input.

## wayside log

Shows deliveries as they happen, or searches in those of the past.

```sh
wayside log --follow
wayside log --customer cus_8841 --failed --since 2h
wayside log --contains in_5521
```

## wayside replay

Sends deliveries again. See [Replay](/docs/retries-and-replay#replay).

## wayside endpoint

```sh
wayside endpoint list --customer cus_8841
wayside endpoint create https://api.example.com/hooks --customer cus_8841
wayside endpoint rotate-secret ep_7Hq2 --keep-old 48h
wayside endpoint disable ep_7Hq2
```

## wayside deploy

Applies `wayside.yaml` to the project. It shows what will change and asks first, unless you add `--yes`.

```text title="Output"
+ rule      Large invoices to finance
~ rule      The old ERP                transform changed
- endpoint  ep_old                     12 deliveries are waiting

Apply 3 changes to acme (live)? (y/N)
```

:::warning
Deleting an endpoint drops the deliveries that are waiting for it. If you only want to pause it, disable it.
:::

## wayside export

Writes all endpoints and their secrets to a file, in a format that is documented and not ours. This is how you leave.

```sh
wayside export --live > endpoints.json
```
