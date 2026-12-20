# Changelog: software-architecture

All notable changes to this skill. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/) as described in the repository README.

## [Unreleased]

## [1.1.0] - 2026-12-20
### Added
- Fixed rule for full-stack frameworks (Next.js, Nuxt, SvelteKit, Remix): the backend never imports frontend code, the frontend reaches the backend only through its API, and anything both need lives in a top-level shared folder (e.g. `src/shared/`). The rule applies even when the repo's other conventions differ.
- Review checklist and signals now flag frontend/backend imports and shared code kept inside one side.
- Eval `fullstack-boundary-review`.

## [1.0.0] - 2026-12-20
### Added
- A decision workflow for structuring a feature: look at the repo first, triage trivial work, interview in short rounds with recommended answers, decide, and build only after the developer agrees.
- `references/decision-guide.md`: the ladder of structure (rungs 0–7), the forces that justify each step up, defaults, how modules talk, and over/under-engineering signals.
- `references/patterns.md`: when, when not, and the cost of each pattern, distilled from the course notes.
- `references/house-style.md`: conventions from the author's projects (people-board, jobak), used when the target repo has none.
- `references/review-checklist.md`: right-sizing review in both directions.
- Evals: `stays-simple-shipping-countries`, `refunds-first-round-questions`, `refunds-decision-after-answers`, `review-growing-shop-codebase`.
