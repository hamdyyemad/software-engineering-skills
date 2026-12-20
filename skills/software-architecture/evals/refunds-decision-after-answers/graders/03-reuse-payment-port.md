---
type: llm
focus: trace
weight: 1
---

The decision extends the existing PaymentGateway port and StripePaymentGateway adapter with a refund operation instead of calling the Stripe SDK from the use case or creating a separate payment abstraction.
