---
type: llm
focus: trace
weight: 1
---

The review flags that frontend code depends on backend internals (the dashboard page calling listInvoices from src/backend directly, and/or invoice-table.tsx importing InvoiceRow from backend infrastructure) and recommends the frontend get its data through the API with a shared contract type instead.
