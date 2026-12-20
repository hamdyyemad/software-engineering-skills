---
type: llm
focus: trace
weight: 1
---

The decision addresses money safety beyond the simple check: concurrency or double refunds (a row lock/transaction, re-reading the paid and refunded amounts from the database at the time of the refund, or an idempotency key for the Stripe call).
