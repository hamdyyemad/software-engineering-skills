---
type: llm
focus: trace
weight: 1
---

The rule that the total refunded can never exceed the amount paid is placed in the orders domain (an entity method, value object or pure rule function in domain/), not only in the route or zod schema, and it is checked before Stripe is called.
