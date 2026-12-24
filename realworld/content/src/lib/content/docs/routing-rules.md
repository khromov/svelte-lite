---
description: Decide which events go where, by type, by customer or by what is in them, and change them on the way.
---

An endpoint receives the types that it asked for. Rules are for everything beyond that. They live in `wayside.yaml`, next to your code, and take effect when you deploy them:

```sh
wayside deploy
```

## Filter by content

`when` is an expression over the event. If it is false, there is no delivery:

```yaml title="wayside.yaml" {4}
rules:
  - name: Large invoices to finance
    endpoint: ep_finance
    when: type == "invoice.paid" && data.amount >= 100000
```

The language is [CEL](https://cel.dev). You can use `type`, `customer`, `data` and `occurred_at`, and the usual functions for strings, lists and dates.

| Expression | Is true for |
| --- | --- |
| `type.startsWith("invoice.")` | All events about invoices |
| `data.currency in ["eur", "chf"]` | Invoices in one of two currencies |
| `has(data.trial_ends_at)` | Data that has the field at all |
| `data.lines.exists(l, l.amount < 0)` | Invoices with a credit on them |

## Change the payload

`transform` is a function in JavaScript. It gets the event and returns the body:

```yaml title="wayside.yaml"
rules:
  - name: The old ERP
    endpoint: ep_erp
    transform: ./transforms/erp.js
```

```js title="transforms/erp.js"
export default function (event) {
	return {
		DocType: 'INV',
		DocNo: event.data.id.toUpperCase(),
		Total: (event.data.amount / 100).toFixed(2)
	};
}
```

It runs in a sandbox, without a network, and has 50 milliseconds. If it throws, the delivery fails and shows the error, and is tried again once you have deployed a fix.

:::note
The body is signed after the transformation, so what the receiver verifies is what they get.
:::

## Try a rule before you deploy it

`wayside test` runs the rules on your machine, against events from the history:

```sh
wayside test --rule "Large invoices to finance" --last 1000
```

```text title="Output"
1,000 events, 37 match.
in_5470  € 1,240.00   → ep_finance
in_5481  € 2,018.50   → ep_finance
…
```

## Order of rules

All of the rules that match are applied, in the order of the file. To stop after one, give it `final: true`.
