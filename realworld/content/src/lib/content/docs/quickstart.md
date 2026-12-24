---
description: Install the command line tool, send an event and watch it arrive. It takes about five minutes.
---

You need an account, which is free, and Node.js, Python or anything else that can send a request.

## Install the command line tool

:::tabs(group=package-manager)
```sh title="npm"
npm install --global @wayside/cli
```

```sh title="pnpm"
pnpm add --global @wayside/cli
```

```sh title="bun"
bun add --global @wayside/cli
```

```sh title="Homebrew"
brew install wayside/tap/wayside
```
:::

Then sign in. This opens your browser, and stores a key for the test project on your machine:

```sh
wayside login
```

## Start something that listens

You can try it without writing a server. `wayside listen` makes an endpoint in your test project and forwards what it receives to your machine:

```sh
wayside listen --customer cus_test --forward http://localhost:3000/hooks
```

```text title="Output"
Endpoint ep_7Hq2 is ready, with the secret whsec_9f2kQ…
Waiting for events. Press Ctrl+C to stop.
```

Leave it running and open a second terminal.

## Send an event

Install the SDK and send one:

:::tabs(group=package-manager)
```sh title="npm"
npm install @wayside/node
```

```sh title="pnpm"
pnpm add @wayside/node
```

```sh title="bun"
bun add @wayside/node
```
:::

```ts title="send.ts" {5-9}
import { Wayside } from '@wayside/node';

const wayside = new Wayside(process.env.WAYSIDE_KEY);

const { id } = await wayside.events.send({
	type: 'invoice.paid',
	customer: 'cus_test',
	data: { id: 'in_5521', amount: 24000, currency: 'eur' }
});

console.log(`Sent ${id}`);
```

`wayside login` has put the key into `.wayside/key`. Pass it on when you run the script:

```sh
WAYSIDE_KEY=$(cat .wayside/key) npx tsx send.ts
```

The first terminal shows the event, and what your server answered:

```text
invoice.paid  evt_01JAXK3V  → localhost:3000/hooks  200  12 ms
```

:::tip
If nothing listens on port 3000, you will see `connection refused`, and a second attempt five seconds later. That is the retry schedule at work. Start a server, and the next attempt gets through.
:::

## Before you go live

- Create a key for production in the dashboard, and keep it in your secret store.
- [Verify the signature](/docs/verifying-signatures) wherever you receive events.
- Decide how your customers register endpoints: in the customer portal, or through your own settings page and [our API](/docs/sending-events#endpoints).
