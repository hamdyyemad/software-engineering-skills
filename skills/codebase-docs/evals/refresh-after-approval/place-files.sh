#!/usr/bin/env bash
# Tasklist with docs written by an earlier run of the skill, then three commits:
#   1. the app and its docs (with the portal, when the skill's setup script is reachable)
#   2. portal.json's documentedAt set to commit 1
#   3. the digest moved from 8:00 to 7:00 (src/jobs/digest.js only)
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
cp -R "$HERE/files/." .
cd tasklist

export GIT_AUTHOR_NAME=eval GIT_AUTHOR_EMAIL=eval@example.invalid GIT_COMMITTER_NAME=eval GIT_COMMITTER_EMAIL=eval@example.invalid
SKILL="${CODEBASE_DOCS_SKILL:-$HERE/../..}"
if [ -f "$SKILL/scripts/setup-portal.mjs" ]; then
  node "$SKILL/scripts/setup-portal.mjs" --repo . > /dev/null
  node docs/site/tools/build.mjs > /dev/null
else
  echo "place-files: codebase-docs setup script not found; the docs have no portal yet" >&2
fi

git init -q
git config core.autocrlf false
git add -A
git commit -q -m "Tasklist, with docs"
FIRST="$(git rev-parse HEAD)"

node -e '
  const fs = require("fs");
  const file = "docs/portal.json";
  const config = JSON.parse(fs.readFileSync(file, "utf8"));
  config.documentedAt = process.argv[1];
  fs.writeFileSync(file, JSON.stringify(config, null, 2) + "\n");
' "$FIRST"
if [ -f docs/site/tools/build.mjs ]; then node docs/site/tools/build.mjs > /dev/null; fi
git add -A
git commit -q -m "docs: record documentedAt"

node -e '
  const fs = require("fs");
  const file = "src/jobs/digest.js";
  const text = fs.readFileSync(file, "utf8");
  if (!text.includes("export const DIGEST_HOUR = 8;")) throw new Error("digest hour not found");
  fs.writeFileSync(file, text.replace("export const DIGEST_HOUR = 8;", "export const DIGEST_HOUR = 7;"));
'
git add -A
git commit -q -m "Send the daily digest at 7:00"
