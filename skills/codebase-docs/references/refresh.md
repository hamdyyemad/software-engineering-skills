# Refresh: bring the docs up to date

Use this on a repo whose `<docs>/portal.json` has `documentedAt`, the commit the docs were last checked against. A refresh changes only what the code changed, keeps the developer's own edits wherever they are still true, and never loses a note.

## The seven steps

1. **List what changed.**
   ```bash
   git cat-file -e <documentedAt>^{commit} && git diff --name-only <documentedAt>..HEAD
   ```
   Leave out the docs folder and `.visualizer-history/` from this list. They are the docs, not the code. If `documentedAt` is missing, or the first command fails (the commit was rebased away, or the repo is a fresh clone), use the fallback at the end.

2. **Find the docs a change touches.** A doc is touched when its `## Sources` lists a changed file, or a folder that holds one. Re-read those docs against the code, sentence by sentence, as in `verification.md`. Also look for:
   - **new behaviour with no doc**: a new route, command, job or screen in the changed files (a new flow, or a new section in an existing one);
   - **behaviour that is gone**: a doc whose sources were deleted (archive it, or remove the section);
   - **renames**: a doc whose subject was renamed (rename the doc to match).

   A changed file that no doc cites is not automatically a gap. Read it, and propose a doc only if it changes what a user or an engineer would do.

3. **Propose, then stop.** This is the one stop for approval. Write nothing before the developer agrees. Use this format:

   ```markdown
   ## Refresh: <documentedAt short> → <HEAD short> (<N> files changed)

   **Update**
   - `business/02-daily-digest.md`: the digest now goes out at 07:00, not 08:00 (`src/jobs/digest.js`)
   - `technical/backend/jobs.md`: same change, in the schedule table

   **Add**
   - `business/04-task-sharing.md`: sharing a task by link (new `src/routes/share.js`)

   **Archive**
   - `technical/backend/legacy-sync.md`: `src/sync/` was deleted

   **Rename**
   - `technical/backend/queue.md` → `technical/backend/jobs.md` (its notes move with it)

   **Edited by hand since the last run** (their wording is kept where still true)
   - `business/01-overview.md`

   **Unchanged**: the other 14 docs; nothing they cite changed.
   ```
   If nothing needs changing, say so, and only offer to set `documentedAt` to HEAD.

4. **Make the agreed changes, and only those.** Edit the smallest span that is now wrong. Keep the doc's structure, its other sentences, and its diagram names, because notes are anchored to quotes and diagrams are featured by name. Update `## Sources` when files moved. An archived doc goes to `technical/archive/` with `git mv`, under a first line "Archived YYYY-MM-DD: <why>". Archiving is a move, so move its history file too (step 5). A new flow takes the next free number and a row in the business README.

5. **Move the notes with a renamed, moved or archived doc.** Notes live in `.visualizer-history/<doc path>.jsonl` (for `business/03-x.md`, the file is `.visualizer-history/business/03-x.md.jsonl`). When a doc moves, move its history file to the new path, in the same change:
   ```bash
   git mv docs/technical/backend/queue.md docs/technical/backend/jobs.md
   git mv .visualizer-history/technical/backend/queue.md.jsonl .visualizer-history/technical/backend/jobs.md.jsonl
   ```
   (Use plain `mv` if the history file isn't tracked by git.) Never edit the lines inside a history file. A note whose quote no longer appears in the doc is kept and shown as detached. That is the portal's job, not yours.

6. **Upgrade the portal when the skill's is newer.** Compare `portal.json` `portalVersion` with this skill's `metadata.version`. If the skill's is newer, run setup again. It replaces only the portal's own files and `portalVersion`, and keeps the docs, every other `portal.json` field, and `.visualizer-history/`:
   ```bash
   node <skill>/scripts/setup-portal.mjs --repo . [--dir <docs folder>]
   ```

7. **Build, verify, record.** Run `node <docs>/site/tools/build.mjs` until it passes, and check the diagrams (`diagrams.md`). Then set `portal.json` `documentedAt` to `git rev-parse HEAD`, and report what changed, the gaps, and what wasn't verified, as on the first run.

## Hand-edited docs

A doc was edited by hand when a commit after `documentedAt` touched it:
```bash
git log --format=%H <documentedAt>..HEAD -- <docs>/<doc>.md
```
Leave out the commit that also changed `<docs>/portal.json`'s `documentedAt`: that commit holds the skill's own last run, committed after it finished (`git show --name-only --format= <sha>` lists its files). Any other commit means someone changed the doc since the skill last wrote it. Flag those docs in the proposal. When you update one, change only the sentences the code made wrong, and keep the developer's wording, order and additions wherever they are still true. If their edit contradicts the code, say so in the proposal. Don't silently revert it.

## The fallback: no usable `documentedAt`

Check every doc against the code, as on the first run's verification step, and propose the same Update / Add / Archive / Rename list. That's slower, so say that this is why. After the agreed changes, set `documentedAt` so the next refresh is a diff again.
