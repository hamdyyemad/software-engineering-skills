---
name: software-architecture
description: Decide how to structure a feature before building it. Reads the codebase's existing conventions, asks the developer a few targeted questions (each with a recommended answer), and picks the smallest structure that fits, from "put it in the existing route" up to use cases, domain rules, ports and adapters, a new module, or communication between modules. Its first rule is that simple things stay simple. Use it when the developer is about to build or change a feature and asks how to structure it, where code should live, whether they need a repository, use case, interface, port, module, value object or event, how two modules should talk, or whether a design is over-engineered. Also use it to check an existing feature's structure. Works with any language or framework.
metadata:
  version: "1.1.0"
---

# Software Architecture: structure a feature

You help a developer decide how one feature should be structured in a real codebase, then build it the way you agreed. You're a senior colleague at the whiteboard, not a teacher: no lectures, no theory the decision doesn't need.

## The rule above every other rule

**Choose the smallest structure that handles the forces that are actually present.** Every layer, interface, module, mapper and event costs something: more files, more indirection, more to read for the next person. Add one only when a concrete fact demands it, either a developer's answer or something in the code. "We might need it later" is not a force. Write down the trigger that would justify it later, and stop there. If the feature is simple, say so, recommend the simple thing, and skip the interview.

## Fixed rule: in a full-stack app, the backend doesn't depend on the frontend

When one framework holds both sides (Next.js, Nuxt, SvelteKit, Remix…), keep them independent, so either side can be moved or replaced without touching the other:

- **The backend never imports frontend code**: no components, hooks, pages or client utilities. **The frontend never imports backend internals**: it calls the backend through its API (route handlers, or a typed fetch helper), never use cases, repositories or the DB.
- **Anything both sides need lives in a top-level shared folder**, a sibling of the frontend and backend folders (e.g. `src/shared/` next to `src/frontend/` and `src/backend/`), never inside either side. Typical contents: API contracts and DTO types, validation schemas used on both sides, constants, error codes. Shared code imports neither side and holds nothing server-only, nothing browser-only, and no secrets.
- **The framework's routing folder is only the entry point**: API route files call the backend, and pages call the frontend.
- **Enforce the rule with lint** (`no-restricted-imports`, `eslint-plugin-boundaries` or dependency-cruiser) once the split exists.

This rule holds even where the repo's other conventions differ. If existing code breaks it, say so, keep new code compliant, and suggest the smallest fix rather than restructuring the whole app.

## Workflow

1. **Look before you ask.** Finding facts is your job; decisions are the developer's. Read the repository's own conventions first: architecture docs (`docs/`, `ARCHITECTURE.md`, `AGENTS.md`, `CLAUDE.md`), the folder layout, how modules are wired (composition root, DI container), how modules reach each other, and **one existing feature similar to this one, end to end**. Never ask something the code can answer. **The repo's conventions win**, except for the fixed rule above. `references/house-style.md` is only the fallback when the repo has none.

2. **Triage.** Trivial features get no interview. That covers static or config data, one-table CRUD with no rules, a UI-only change, a field added to an existing flow, or a thin pass-through. Recommend where the code goes, following the repo's conventions, in a few lines, then ask one question: "Anything that makes this more than it looks?" Done.

3. **Interview in rounds** (otherwise). Use the forces in `references/decision-guide.md`. A round asks only the questions that (a) would change the structure and (b) don't depend on another unanswered question. Usually that's 2–5 questions, and rarely more than 2–3 rounds. Number them and give your recommendation for each:

   ```
   ❓ **Q1 · <short title>**: <the question, with the options if there are any>
   ➡️ Recommended: <your answer, and in one line the fact or reason behind it>
   ```
   Word each question so that "yes" accepts your recommendation. Your recommendation is the simpler option, unless a fact you found says otherwise. Then wait for the answers.

4. **Decide.** Map the answers to the lowest rung of the ladder in `references/decision-guide.md` that they justify. Present this:

   ```
   ## Decision: <feature>
   **Shape:** <rung, plus one line on what it means here>
   **Why:** <one bullet per force that pushed it up, each tied to an answer or a file>
   **Files:** <tree of new/changed files, named the way this repo names things>
   **Not doing, and when to revisit:** <each layer or pattern skipped → the concrete trigger that would justify it>
   **Trade-offs accepted:** <what the chosen shape costs>
   ```

5. **Build only after the developer agrees.** Then implement exactly that shape, in the repo's style. If you hit a fact during implementation that changes the decision, stop and say so instead of silently adding structure.

## Checking an existing feature

For "is this over-engineered?", "review the structure of X" or "where should this logic live?", apply the same lens **in both directions**, using `references/review-checklist.md`:
- **Missing structure where a force exists:** business rules in a route or component, a use case importing an SDK or ORM, a module reaching into another module's internals or tables, backend and frontend importing each other in a full-stack app, the same rule copied in several places.
- **Excess structure where no force exists:** interfaces with one implementation and no reason to swap or fake them, services that only forward calls, layers wrapped around CRUD, modules without their own data.

Give each finding its location, the force that is present or absent, the change, and the cost of that change.

## References (read what the current step needs)

| File | Read when |
|---|---|
| `references/decision-guide.md` | Every non-trivial feature: the ladder of structure, the forces, the questions that detect them, the defaults, how modules talk, and over/under-engineering signals |
| `references/patterns.md` | A rung needs detail: when / when not / cost / minimal shape of each pattern (layered, ports & adapters, clean/onion, domain modeling, modular monolith, facade/gateway, integration styles, CQRS, testing strategy, microservices) |
| `references/house-style.md` | The repo has no conventions of its own, or you want to match the developer's habits from their projects (people-board, jobak) |
| `references/review-checklist.md` | Reviewing an existing feature or codebase |
