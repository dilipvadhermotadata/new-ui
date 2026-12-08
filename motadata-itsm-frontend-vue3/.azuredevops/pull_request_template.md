<!--
Title format: <Type> <ID>: [<Module>] <what changed>
  e.g. Bug 46820: [Workflow] Validate password for webhook basic auth
Faster: run /review-pr in Claude Code and paste its description block over this template.
-->

## What and why

<!-- One work item, one concern. 2–4 bullets: what changed and why. -->

-

## How to test

<!-- Steps a reviewer can follow. Add screenshots or a short clip for UI changes. -->

1.

## Size

<!-- Numbers from: node scripts/pr-size-check.mjs origin/<target-branch> -->

**Status:** <!-- ✅ SIZE OK · ⚠️ OVER TARGET · ❌ HARD LIMIT -->

|                 | Lines | Files |
| --------------- | ----: | ----: |
| Reviewable code |       |       |
| ↳ in new files  |       |       |
| Tests           |       |       |

- [ ] Tests for the changed behavior are in this PR
- [ ] Nothing unrelated mixed in (refactors, formatting, dependency bumps, tooling, `.claude/`)

<!-- Over target? Say why it couldn't be split. -->

## Part of a larger change?

<!-- No — or: PR 2 of 7 in <plan> · flag: <name> · integration branch: feature/<id>-<slug> -->

## Risk

<!-- What could break, and who should know. Shared components, stores or routes touched? -->

## Review verdict

<!-- Filled by /review-pr: code verdict and PR size status side by side. Leave empty if you didn't run it. -->
