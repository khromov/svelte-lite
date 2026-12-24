---
title: What a webhook signature has to cover
description: An HMAC over the body is the part that everybody gets right. The other three mistakes are the ones that we keep finding.
date: '2026-08-11'
author: Samir Haddad
tags: [security, api]
cover: signatures
---

A webhook endpoint is a public URL that changes things. Anybody who finds it can send it a request, so the receiver has to know which ones are real. The usual way is a signature: sender and receiver share a secret, the sender hashes the message with it, and the receiver does the same and compares.

In the last year we have helped some three hundred teams move their existing webhooks to Wayside, and we read their code while we were at it. Nearly all of them had a signature. About half had at least one of the mistakes below.

## Sign the bytes, not the object

This is the most common one, and usually it does not look like a security problem but like a flaky test:

```ts title="Fails now and then"
app.use(express.json());

app.post('/hooks', (request, response) => {
	const expected = hmac(secret, JSON.stringify(request.body));
	// ...
});
```

By the time the handler runs, the body has been parsed and written out again. If the sender puts a space after a colon, writes `1.0` or escapes a slash, the bytes are different and so is the hash. It works until a customer has an umlaut in their name.

Take the body before anything parses it:

```ts title="Works" {1,4}
app.post('/hooks', express.raw({ type: 'application/json' }), (request, response) => {
	verify(secret, request.headers, request.body);

	const event = JSON.parse(request.body);
	// ...
});
```

## Sign the time as well

A signature over the body alone is valid for ever. Somebody who gets hold of one request, from a log file or a proxy, can send it again next year, and it will check out.

So the timestamp has to be part of what is signed, and the receiver has to reject the ones that are too old:

```ts title="verify.ts" {5,8-9}
import { createHmac, timingSafeEqual } from 'node:crypto';

export function verify(secret: string, headers: Headers, body: string) {
	const id = headers.get('webhook-id');
	const timestamp = Number(headers.get('webhook-timestamp'));
	const signatures = headers.get('webhook-signature')?.split(' ') ?? [];

	const age = Math.abs(Date.now() / 1000 - timestamp);
	if (!(age < 5 * 60)) throw new Error('This is too old');

	const expected = createHmac('sha256', Buffer.from(secret, 'base64'))
		.update(`${id}.${timestamp}.${body}`)
		.digest();

	const valid = signatures.some((signature) => {
		const given = Buffer.from(signature.replace('v1,', ''), 'base64');
		return given.length === expected.length && timingSafeEqual(given, expected);
	});
	if (!valid) throw new Error('This was not signed by us');
}
```

Note the way in which the age is compared. If the header is missing or is not a number, `timestamp` is `NaN`, and every comparison with it is false. `if (age > 300)` would let that request through.

The ID is in there too. With all three signed, nobody can take the body of one event and pass it off as another.

## Compare in constant time

`===` on two strings stops at the first character that differs. In theory an attacker can measure how long the comparison takes, and guess a signature one character at a time.

In practice this is hard to do across the internet. But `timingSafeEqual` is in the standard library, costs nothing, and saves you from having to argue about how hard. The one thing to know is that it throws if the lengths differ, so check them first.

## Leave room for a second secret

Secrets leak. They end up in a screenshot, in a repository, in the laptop of somebody who has left. The question is what happens next, and for many senders the answer is an outage: the moment you create a new secret, every request is signed with it, and every receiver that still has the old one starts to refuse them.

That is why `webhook-signature` is a list:

```http
webhook-signature: v1,K5oZfzN95Z9UVu1Es… v1,Wv3k8TzPbN0qYx7Lm…
```

While you rotate, each request carries a signature for both secrets, and the receiver accepts it if any of them matches. You create the new one, deploy it to the receiver at your own pace, and then retire the old one:

```sh
wayside endpoint rotate-secret ep_7Hq2 --keep-old 48h
```

:::important
Give each endpoint its own secret. With one for all of them, any customer can sign requests to all the others.
:::

## What a signature does not do

It proves who sent the message and that nobody changed it. It does not hide anything: the body is as readable as TLS leaves it, and it is in plain text in your logs and ours. If a payload has something in it that should not be there, leave it out, and send the ID of the record instead. The receiver can then fetch it with credentials of its own.

## Do not invent your own

All of this is written down in the [Standard Webhooks](https://www.standardwebhooks.com) specification, with libraries for most languages that check a signature in one call. We use its format for every new endpoint. If your customers already verify something else, we can sign in your format for as long as you need it, but for a new product there is no reason to come up with one.
