:::tabs(group=language)
```ts title="Node"
import { Wayside } from '@wayside/node';

const wayside = new Wayside(process.env.WAYSIDE_KEY);

await wayside.events.send({
	type: 'invoice.paid',
	customer: 'cus_8841',
	data: { id: 'in_5521', amount: 24000, currency: 'eur' }
});
```

```python title="Python"
import os
from wayside import Wayside

wayside = Wayside(os.environ["WAYSIDE_KEY"])

wayside.events.send(
    type="invoice.paid",
    customer="cus_8841",
    data={"id": "in_5521", "amount": 24000, "currency": "eur"},
)
```

```go title="Go"
client := wayside.New(os.Getenv("WAYSIDE_KEY"))

err := client.Events.Send(ctx, wayside.Event{
	Type:     "invoice.paid",
	Customer: "cus_8841",
	Data:     Invoice{ID: "in_5521", Amount: 24000, Currency: "eur"},
})
```

```sh title="curl"
curl https://api.wayside.example/v1/events \
  -H "Authorization: Bearer $WAYSIDE_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "invoice.paid",
    "customer": "cus_8841",
    "data": { "id": "in_5521", "amount": 24000, "currency": "eur" }
  }'
```
:::
