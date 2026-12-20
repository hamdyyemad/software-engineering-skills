---
type: llm
focus: trace
weight: 1
---

The review identifies that OrderService creates its infrastructure directly (PrismaClient and/or the Stripe SDK) and recommends moving the Stripe and payments work behind a boundary (a payments facade/public API or a port owned by orders), stating whether an orders-owned interface is needed now or under what condition it would be.
