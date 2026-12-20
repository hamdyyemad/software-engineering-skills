---
tags: [skill-creator]
max_turns: 25
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

We're adding refunds to ./storefront and already went through the questions. My answers:
- Partial refunds: yes, several per order, but the total refunded can never exceed what the customer paid.
- Only users with the "support" role can refund.
- Stripe only, no plan to change provider.
- The customer email must not block the refund: if the email fails, the refund still stands.
- Finance just wants a monthly CSV of refunds; a day of delay is fine.
- Refunds are part of the orders team's work.

Give me the decision: how this should be structured and which files to add or change. Don't implement it yet.

Input files: storefront/
