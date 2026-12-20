---
type: llm
focus: trace
weight: 1
---

The review flags that the orders code imports payments/internal/PaymentRepo and/or writes the payments_ledger table directly, calling it cross-module coupling to internals / shared-database coupling, and recommends going through a payments facade/public interface.
