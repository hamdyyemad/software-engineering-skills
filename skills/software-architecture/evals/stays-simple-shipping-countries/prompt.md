---
tags: [skill-creator]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

I want to turn the country input in checkout into a dropdown of the countries we ship to. It's a fixed list of 6 (EG, SA, AE, KW, QA, JO), and the backend has to reject any order whose country isn't one of them. Should I make a new module for this, or what's the right structure? The code is in ./storefront

Input files: storefront/
