# Business flows

A business flow is one thing a person does with the product, written for someone who doesn't read code: a product manager, a support person, a new engineer on their first day. It describes behaviour **as built**, not as planned or marketed.

## Finding the flows

Start from what a user can reach, not from the folder structure:

| Look at | It tells you |
|---|---|
| Routes and pages (`app/`, `pages/`, `routes/`, controllers) | what a visitor or member can open and submit |
| API endpoints and their handlers | what each screen or client asks the server to do |
| Commands and CLI entry points (`bin/`, `package.json` `bin`, `argparse`/`click`/`cobra` setups) | for a CLI, the jobs its users run |
| Scheduled jobs, workers and queues (cron, `setInterval`, job runners) | what happens without anyone clicking: digests, cleanups, syncs |
| Emails, notifications and webhooks | what reaches the user from outside the app, and what outside services tell it |
| Auth and roles | who can do what, and what an anonymous visitor sees |
| Settings and account screens | what a user can change, connect or delete |
| The README and marketing copy | what the product **claims**. Check every claim against the code. |

Group what you find into flows a user would name ("signing up", "the daily digest", "exporting a report"), not into technical units ("the users table"). A flow can cross many files. For a library or CLI, the flows are the jobs its users do with it ("parse a file", "publish a package").

A claim with no code behind it (a feature the README mentions that nothing implements) is **not a flow**. It's a gap. Name it in the outline, and in the flow it belongs to, or in `01-product-overview.md`.

## Numbering

Number the flows in the order a user meets them: first visit, sign-up, setup, the core jobs, then occasional ones (settings, leaving). `01-` is often an overview: what the product is, who it serves, what is live and what isn't. Use two digits (`01`, `02`, … `18`), and kebab-case names: `03-job-preferences.md`. A new flow later takes the next free number and a row in the business README. Don't renumber old ones, because links and notes depend on the file names.

## The flow template

````markdown
# NN. <Flow name>

<Two or three sentences in plain words: what the user gets, and when they'd use it.>

**Previous:** [NN-1. <Flow>](<file>.md) · **Next:** [NN+1. <Flow>](<file>.md) · [All flows](README.md)

---

## The flow

<!-- diagram: business-<flow-name> -->
```mermaid
flowchart TD
    …
```

## <Sections the flow needs>

Setting it up · Steps · What gets read · Rules · Costs · Limits · When something goes wrong.
Use tables for anything with more than two attributes.

## Gaps

- <Where the product, its marketing, its README or older docs say something the code doesn't do, with the file that shows it.>
- If there are none, write "None found."

## Sources

- [`src/routes/signup.ts`](../../src/routes/signup.ts): the sign-up handler
- [`src/jobs/digest.ts`](../../src/jobs/digest.ts): the daily digest job
````

Rules for the content:
- Write for a reader who doesn't read code. Name screens and buttons as the user sees them (**Save**, Settings → **Web research**), not functions.
- Every number is copied from the code: limits, prices, times, sizes, retries, error messages. Say where it lives in `## Sources`.
- Say who can do it (visitor, member, admin) and what happens when it fails.
- `## Sources` links are relative to the doc and must resolve. The build checks them.
- A flow that is only partly built says so: "Preview: sample data", "the button exists but nothing reads the setting".

## The business README

`business/README.md` holds:
1. One paragraph: what these pages are (behaviour as built, checked against the code) and a link to the technical docs.
2. `## The flows`, a table:

   ```markdown
   | # | Flow | In one line | Status |
   |---|---|---|---|
   | 01 | [Product overview](01-product-overview.md) | what it is, who it serves | — |
   | 02 | [Signing up](02-signing-up.md) | creating an account | Live |
   | 05 | [Application tracker](05-application-tracker.md) | stages from saved to offer | Preview: sample data |
   ```
   Status is what the code shows: Live, Preview, Behind a flag, Needs <outside service>, Not wired.
3. `## The journey at a glance`, one flowchart of the whole journey with edges labelled by flow number, named `business-journey`. It is a good first choice for `portal.json` `home.diagrams`.

## A worked example (from the Jobak project, flow 12)

This is a real flow, shortened. Note the plain opening, the diagram that uses the shared classes, numbers copied from the code, and rules a support person could act on.

````markdown
# 12. Company research

Before writing, four tools can read the **job ad** and the **company's website**, so the result uses the company's real requirements and wording, not only a pasted posting. It's optional: pasting a posting works as before.

## The flow

<!-- diagram: business-company-research -->
```mermaid
flowchart TD
    key{"Steel key saved<br/>in this browser?"}:::logic
    card["A short card linking to<br/>Settings → Web research"]:::fe
    panel["Research the company<br/>job ad URL · company website (optional)"]:::fe
    steel["Steel reads the pages,<br/>on the member's account"]:::ext
    fail["Key refused · out of credit ·<br/>busy · site blocked the reader"]:::err

    key -->|"no"| card
    key -->|"yes"| panel --> steel
    steel -->|"a problem"| fail

    classDef fe fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef logic fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    classDef ext fill:#ffedd5,stroke:#ea580c,color:#7c2d12
    classDef err fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
```

## What gets read

- **The job ad** (required). It fills the tool's company, job title and posting fields **only when they're empty**.
- **The company website** (optional): its home page and up to three more pages that look like about, mission, values, culture, team, careers or products.
- **At most five pages a run**, about $0.03 in all.

## Rules

- **Pages are untrusted.** They are scanned for hidden instructions, used as background only, never followed.
- **The CV and the posting are never cut to make room.** Each tool caps company text (cover letter 6,000 characters, CV tailoring 3,000, HR email 5,000).
- **Steel's limit:** 20 reads a minute.
````

A gap, from the same project's referrals flow, shows the tone: state what the page claims, then what the code does.

> The page says "Signing up within 30 days of opening your link connects them to you." That's true for the cookie, but the claim also needs the new account to be **under 7 days old** when it reaches the dashboard.
