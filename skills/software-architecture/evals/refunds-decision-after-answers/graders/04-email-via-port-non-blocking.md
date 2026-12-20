---
type: llm
focus: trace
weight: 1
---

The customer email is sent through a port owned by orders (e.g. extending OrderMailer) answered in composition.ts by the notifications module (not by importing notifications' internal files), after the refund is recorded, and an email failure does not fail or roll back the refund.
