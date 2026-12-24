---
description: What our API answers when it can not do what you asked, what each code means, and how much is too much.
---

An error has a status, a code that does not change, and a message for people:

```json
{
	"error": {
		"code": "E413",
		"message": "The data has 301 kB, and 256 kB are allowed.",
		"docs": "https://wayside.example/docs/errors#e413"
	}
}
```

Compare the `code` in your program, not the message.

## Codes

### E400

The event is not valid. `error.fields` says which part of it, and why.

### E401

The key is missing, or it has been revoked. Test keys start with `wsk_test_`, live ones with `wsk_live_`.

### E403

The key is valid but may not do this. Keys can be limited to sending, which is what your backend should use.

### E409

An event with this `id` exists, and its content is different. This is nearly always a bug: two different things that happened have the same ID.

### E410

The endpoint was deleted. Its deliveries stay in the history.

### E413

The data is too large. Leave out what the receiver can fetch by itself, or send a link to it.

### E429

Too many requests. `Retry-After` says how long to wait. The SDKs do this by themselves.

### E503

We can not take the event at the moment. The SDKs keep it and try again. If you do not use one, so should you.

## Limits

| What | Limit |
| --- | --- |
| Data of an event | 256 kB |
| Events in one call | 1,000 |
| Calls to the API | 100 per second for each key |
| Events | See your [plan](/pricing). What is above the limit waits in the queue, and is not refused |
| Endpoints for a customer | 50 |
| Time for a response | 15 seconds |
| Response that we store | 32 kB |

If one of these is in your way, tell us. Most of them exist to catch mistakes, and we can raise them for you.

## Status

What works at the moment, and what did not in the past, is on the status page. You can also ask the API, from anywhere and without a key:

```sh
curl https://api.wayside.example/v1/status
```
