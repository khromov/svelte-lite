---
title: Your webhook sender is a door into your network
description: You let strangers type in a URL, and then your server opens it. Everything that follows from this, and how to close it.
date: '2026-03-24'
author: Brónagh Kelly
tags: [security, engineering]
cover: ssrf
---

Describe webhooks to somebody who breaks into systems for a living and watch them smile. A customer gives you a URL. Your server, inside your network, sends a request to it and often shows them the response. It is called server-side request forgery, and with webhooks it is not a bug but the feature.

We have had this tested by three firms, and each found something. Here is the list, so that you can have it for less.

## What can go wrong

Suppose that a customer enters this as their endpoint:

```text
http://169.254.169.254/latest/meta-data/iam/security-credentials/
```

On most clouds this address answers every machine with its own credentials. If your dashboard shows the response of a test event, you have just printed them. The same goes for `http://localhost:9200`, for `http://redis:6379`, and for the admin page that has no password because it is only reachable from the inside.

## Checking the URL is not enough

The first idea is to look at the host and refuse the bad ones:

```ts title="Not enough"
const { hostname } = new URL(input);
if (hostname === 'localhost' || hostname.startsWith('10.')) throw new Error('Not allowed');
```

There are more ways around this than we can list. Some of our favourites:

- `http://2130706433` is `127.0.0.1` written as one number, and `http://0x7f.1` is too.
- `http://[::ffff:10.0.0.1]` is a private address in an IPv6 coat.
- `http://innocent.example` can have an A record that points to `127.0.0.1`. Anybody can put anything into their own DNS.

So the check has to look at the address after the name has been resolved. But that has a hole too. If you resolve it, check it, and then hand the URL to an HTTP client, the client resolves it *again*, and a DNS server with a lifetime of zero gives a different answer the second time. This is called DNS rebinding, and there are ready-made tools for it.

## Check at the moment you connect

The one place where it can not be fooled is the socket. In Node you can pass your own lookup to the client, so that the address that you check is the one that it connects to:

```ts title="agent.ts" {21}
import { lookup } from 'node:dns';
import { BlockList } from 'node:net';
import { Agent } from 'undici';

const blocked = new BlockList();
blocked.addSubnet('10.0.0.0', 8);
blocked.addSubnet('127.0.0.0', 8);
blocked.addSubnet('169.254.0.0', 16);
blocked.addSubnet('172.16.0.0', 12);
blocked.addSubnet('192.168.0.0', 16);
// and a dozen more, see the registries of IANA

const is_blocked = ({ address, family }) =>
	blocked.check(address, family === 6 ? 'ipv6' : 'ipv4');

export const agent = new Agent({
	connect: {
		lookup(hostname, options, callback) {
			lookup(hostname, { ...options, all: true }, (error, addresses) => {
				if (error) return callback(error);
				if (addresses.some(is_blocked)) return callback(new Error('Private address'));
				callback(null, addresses);
			});
		}
	}
});
```

It is better to allow what is public than to block what is not, and better still to do it with a library that somebody maintains.

## Do not follow redirects

An endpoint that passes every check can answer with `302 Location: http://169.254.169.254/`, and most clients follow it without asking you. Turn it off:

```ts
await fetch(endpoint.url, { method: 'POST', body, redirect: 'manual', dispatcher: agent });
```

There is no good reason for a webhook to be redirected. If an endpoint has moved, its owner should hear about it.

## Then assume that all of it failed

Code has bugs, and the next one of these has not been invented yet. So the machines that send webhooks should have nothing to find around them:

1. Put them in a network of their own, with no route to anything internal. If the firewall drops the packet, it does not matter what the code thought about it.
2. Give them no credentials. Ours can read from one queue and write to one log, and do not know how to reach a database.
3. Turn off the metadata service, or demand a token for it, which a plain request does not have.
4. Let them out through fixed addresses. Your customers will ask for that anyway, for their own firewalls.

## Say less

Finally, think about what you show. A connection that is refused and one that times out tell somebody whether a port is open, and from that a map of your network can be drawn, one test event at a time. We show the full response only if it came from an address that is public. For everything else the log says "This endpoint can not be reached", and nothing more.

:::caution
If you have a **Send test event** button that anybody can press after signing up, try it with the address at the top of this post. Today would be good.
:::

None of this is hard. It is only easy to forget, because the feature that opens the door is the same one that you were asked to build.
