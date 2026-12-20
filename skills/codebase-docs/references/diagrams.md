# Diagrams

Every diagram is a Mermaid block in a `.md` file. The portal draws it in place, and lists it in the Diagrams view under its name. One diagram per idea: a flow, a request, a context, the data. A diagram that tries to show everything shows nothing.

## The marker

Put a name on the line before every block (one blank line between them is allowed):

````markdown
<!-- diagram: business-signup -->
```mermaid
flowchart TD
    …
```
````

- Names are kebab-case and unique across all the docs. The build fails on a missing marker or a name used twice.
- Prefix the name with where it lives: `business-<flow>` for flows, `<area>-<topic>` for technical docs (`backend-request-lifecycle`, `system-context`).
- The names in `portal.json` `home.diagrams` must match exactly, or that diagram is left off the home page.

## The six colour classes

Every diagram uses the same classes, so a colour means the same thing everywhere. The portal's dark mode recognises these exact fills and redraws them dark. Paste only the lines a diagram uses, at the end of its block:

```text
    classDef fe fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef logic fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    classDef db fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef ext fill:#ffedd5,stroke:#ea580c,color:#7c2d12
    classDef err fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef infra fill:#f3f4f6,stroke:#6b7280,color:#111827
```

| Class | For |
|---|---|
| `fe` | what the user sees: screens, pages, buttons, the CLI's output |
| `logic` | decisions and server-side logic: use cases, rules, checks, handlers |
| `db` | stored data: tables, files, caches, browser storage |
| `ext` | outside services: payment, email, AI providers, third-party APIs |
| `err` | failures and the messages users get |
| `infra` | plumbing: middleware, queues, schedulers, proxies, build steps |

Apply a class with `:::name` on a node (`A["Save"]:::fe`) or `class A,B fe`. The build fails when a class is used but not declared in that diagram. Add a legend of these six to the technical README once, not to every diagram.

## Kinds of diagram

| To show | Use |
|---|---|
| A flow with decisions | `flowchart TD` (top-down) or `LR` for a short chain |
| A request across components, in order | `sequenceDiagram` |
| Tables and their relations | `erDiagram` |
| Stages something moves through | `stateDiagram-v2` |
| The system and its neighbours | `flowchart LR` with `ext` nodes around the system |

## Mermaid's traps

These break a diagram, or show the wrong text. The build catches the first three. Check the rest by eye, and with `window.docsCheckDiagrams()`.

- **`call` as a node id** is a reserved word: `start --> call --> done` fails. Use `callApi` or `c1["call"]`. (The word inside a label is fine.)
- **`;` in a sequence message** ends the line: `A->>B: save; reply` loses "reply". Use a comma, or `#59;`.
- **A class used without its `classDef`** draws the node unstyled. Declare every class the diagram uses.
- **`end` in lower case as a node id or a whole label** breaks a flowchart. Use `done`, or write `End`.
- **Labels with punctuation**: parentheses, brackets, `:`, `#`, `|`, `<`, `>` or quotes inside a label need the label in double quotes: `A["POST /api/items (JSON)"]`. Inside a quoted label, write `#quot;` for a double quote.
- **Line breaks** in a label are `<br/>`, not `\n`.
- **Edge labels** go in quotes after the arrow: `A -->|"no key"| B`.
- **Special node shapes** come from the brackets: `(["…"])` stadium, `[("…")]` database, `{"…"}` decision. A bracket typo changes the shape or fails.
- **Very long labels** make a wide, unreadable diagram. Keep labels to a few words, and put detail in the text below.

## Checking that every diagram renders

1. `node <docs>/site/tools/build.mjs` must pass. It runs the text checks above.
2. Serve the portal (`node <docs>/site/tools/serve.mjs --port 4400`), open `http://127.0.0.1:4400/#diagrams`, and run `await window.docsCheckDiagrams()` in the page. It parses every diagram and returns `{ total, failed: [{ name, doc, error }] }`. `failed` must be empty.
3. Without a browser tool, ask the developer to open the Diagrams view: a diagram that fails shows its error in place of the drawing.
