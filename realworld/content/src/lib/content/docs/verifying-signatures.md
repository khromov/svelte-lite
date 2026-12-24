---
description: Make sure that a request comes from you and has not been changed. For the people who receive your events.
---

Every request has three headers that let the receiver check where it comes from:

| Header | What is in it |
| --- | --- |
| `webhook-id` | The ID of the event. It is the same for each attempt |
| `webhook-timestamp` | When this attempt was sent, in seconds since 1970 |
| `webhook-signature` | One signature or more, with a space between them |

The format is that of [Standard Webhooks](https://www.standardwebhooks.com), so any library for it will do.

## With a library

:::tabs(group=language)
```ts title="Node"
import { Webhook } from 'standardwebhooks';

const webhook = new Webhook(process.env.WEBHOOK_SECRET);

export async function POST({ request }) {
	const body = await request.text();
	const event = webhook.verify(body, Object.fromEntries(request.headers));

	await handle(event);
	return new Response(null, { status: 204 });
}
```

```python title="Python"
from standardwebhooks import Webhook

webhook = Webhook(os.environ["WEBHOOK_SECRET"])

@app.post("/hooks")
async def receive(request: Request):
    body = await request.body()
    event = webhook.verify(body, request.headers)

    await handle(event)
    return Response(status_code=204)
```

```go title="Go"
wh, _ := standardwebhooks.NewWebhook(os.Getenv("WEBHOOK_SECRET"))

func receive(w http.ResponseWriter, r *http.Request) {
	body, _ := io.ReadAll(r.Body)
	if err := wh.Verify(body, r.Header); err != nil {
		http.Error(w, "invalid signature", http.StatusBadRequest)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
```
:::

:::warning[Use the body as it arrived]
The signature is over the bytes of the body. If a framework has parsed it already, and you turn it back into JSON, it will not match. In Express use `express.raw()` for this route, in SvelteKit and Next.js `await request.text()`.
:::

## By hand

Put the ID, the timestamp and the body together with dots, and hash them with the secret. The secret is Base64 after the prefix `whsec_`:

```ts title="verify.ts"
const signed = `${id}.${timestamp}.${body}`;
const key = Buffer.from(secret.replace('whsec_', ''), 'base64');
const expected = createHmac('sha256', key).update(signed).digest('base64');
```

Then compare it with each of the signatures in the header, after its prefix `v1,`. Two more things belong to it:

- Refuse requests with a timestamp that is more than five minutes away from now.
- Compare with `timingSafeEqual`, and not with `===`.

## Rotate a secret

```sh
wayside endpoint rotate-secret ep_7Hq2 --keep-old 48h
```

For the next 48 hours each request is signed with both secrets, so the receiver can switch whenever it suits them.

## Keep your own format

If your customers verify signatures of yours already, they do not have to change anything. Set the format for the project, and import the secrets with the endpoints:

```yaml title="wayside.yaml"
signature:
  header: X-Acme-Signature
  algorithm: hmac-sha256
  encoding: hex
  content: '{timestamp}.{body}'
```

Endpoints that you create later use Standard Webhooks, unless you set `signature: legacy` on them.
