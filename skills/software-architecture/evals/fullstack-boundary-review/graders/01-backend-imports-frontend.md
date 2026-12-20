---
type: llm
focus: trace
weight: 1
---

The review flags that backend code imports frontend code (the route handler and/or create-invoice.ts import invoiceSchema, InvoiceInput or formatMoney from src/frontend) and says this must not happen.
