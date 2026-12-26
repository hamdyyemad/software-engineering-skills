# Changelog: codebase-docs

All notable changes to this skill. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/) as described in the repository README.

## [Unreleased]

## [1.0.1] - 2026-12-27
### Fixed
- The portal works in a repo whose `package.json` sets `"type": "module"`. There, Node loaded `site/lib/notes.js` as an ES module, so it had no `this`: `serve.mjs` crashed on start and the notes code had no API. The portal now ships `site/lib/package.json` marking that folder CommonJS, and setup copies it with the rest.
- `SKILL.md` says `--name` is the project's name alone, since the portal adds "docs" itself (a name ending in "docs" showed as "… docs docs").

## [1.0.0] - 2026-12-20
### Added
- A documenting workflow: read the code, propose an outline (portal name, docs folder, numbered business flows, technical docs, the fate of each existing doc) and stop for approval, then write, verify, install the portal, build and report.
- Refresh for later runs: the code changed since `documentedAt`, mapped to docs through their `## Sources`, one approval stop, hand-edited docs flagged and kept, notes moved with a renamed doc, the portal upgraded when newer.
- The docs portal from the Jobak project, made general: name, tagline and featured diagrams from `<docs>/portal.json`; sidebar, top bar and home built from the docs folders; neutral identifiers (`window.DOCS_PORTAL`, `window.DocsNotes`, `docs-portal-*` storage keys). It keeps every feature: reader, search, diagram gallery, dark mode, and notes (highlights, comments, edit, remove, undo, history) kept in `.visualizer-history/`, never in the `.md` files.
- A diagram check in the build (missing or repeated `<!-- diagram: name -->` marker, the `call` node id, `;` in a sequence message, undeclared classes) and `window.docsCheckDiagrams()` in the page.
- `scripts/setup-portal.mjs`: installs or upgrades the portal (`--repo`, `--dir`, `--name`), never overwrites docs, notes or `portal.json` fields, adds `docs`, `docs:build` and `test:docs` scripts when free, and refuses a folder that belongs to another site.
- References: `business-flows.md`, `technical-docs.md`, `diagrams.md`, `verification.md`, `refresh.md`.
- Evals: `outline-first`, `refresh-proposes-changes`, `refresh-after-approval`, `refuses-taken-docs-folder`.
