#!/bin/bash
# scripts/ai-review.sh - Senior Frontend Engineer code review using Claude AI
#
# Usage:
#   npm run review            # Review staged files
#   npm run review -- --all   # Review all modified files (staged + unstaged)

set -uo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

# ─── Determine target files ───────────────────────────────────────────
if [[ "${1:-}" == "--all" ]]; then
  FILES=$(git diff --name-only --diff-filter=ACM HEAD 2>/dev/null | grep -E '\.(js|vue)$' | grep '^src/' || true)
  echo -e "${CYAN}▶ Mode: all modified files (staged + unstaged)${NC}"
else
  FILES=$(git diff --cached --name-only --diff-filter=ACM 2>/dev/null | grep -E '\.(js|vue)$' | grep '^src/' || true)
  echo -e "${CYAN}▶ Mode: staged files only${NC}"
fi

if [[ -z "$FILES" ]]; then
  echo -e "${GREEN}✅ No .js/.vue files to review.${NC}"
  exit 0
fi

FILE_COUNT=$(echo "$FILES" | wc -w)
echo -e "${CYAN}▶ Reviewing ${FILE_COUNT} file(s)${NC}"
echo ""

# ─── Collect lint errors for context ──────────────────────────────────
echo -e "${BLUE}[1/3] Running ESLint...${NC}"
ESLINT_OUTPUT=$(npx eslint --no-fix $FILES 2>&1 || true)
ESLINT_PROBLEMS=$(echo "$ESLINT_OUTPUT" | grep -oP '\d+ problem' | grep -oP '\d+' || echo "0")
if [[ "$ESLINT_PROBLEMS" -gt 0 ]]; then
  echo -e "${YELLOW}     ${ESLINT_PROBLEMS} problem(s) found${NC}"
else
  echo -e "${GREEN}     Clean${NC}"
fi

SEMGREP_OUTPUT=""
SEMGREP_BIN=".venv-semgrep/bin/semgrep"
if [[ -x "$SEMGREP_BIN" ]]; then
  echo -e "${BLUE}[2/3] Running Semgrep...${NC}"
  SEMGREP_OUTPUT=$($SEMGREP_BIN --config .semgrep/ --error $FILES 2>&1 || true)
  SEMGREP_FINDINGS=$(echo "$SEMGREP_OUTPUT" | grep -oP 'Findings: \K\d+' || echo "0")
  if [[ "$SEMGREP_FINDINGS" -gt 0 ]]; then
    echo -e "${YELLOW}     ${SEMGREP_FINDINGS} finding(s)${NC}"
  else
    echo -e "${GREEN}     Clean${NC}"
  fi
else
  echo -e "${YELLOW}[2/3] Semgrep not installed, skipping${NC}"
fi

# ─── Collect diffs ────────────────────────────────────────────────────
echo -e "${BLUE}[3/3] Collecting diffs...${NC}"
DIFF_OUTPUT=$(git diff --cached -- $FILES 2>/dev/null || true)
if [[ -z "$DIFF_OUTPUT" ]]; then
  DIFF_OUTPUT=$(git diff -- $FILES 2>/dev/null || true)
fi
echo -e "${GREEN}     Done${NC}"
echo ""

# ─── Build review prompt ──────────────────────────────────────────────
REVIEW_PROMPT=$(cat <<'HEREDOC'
You are a **Senior Frontend Engineer** reviewing Vue 3 code in a Motadata ITSM codebase.

Review the staged diffs below and provide actionable suggestions. Do NOT make any edits — only provide feedback.

## Review Checklist

### 1. Vue 3 / Composition API
- Proper `<script setup>` usage with `defineProps`, `defineEmits`, `defineOptions`
- Correct reactive patterns (`ref`, `computed`, `watch`) — no unnecessary `.value` in templates
- No Options API leftovers (`data()`, `methods`, `mounted()` etc.)
- Lifecycle hooks used correctly (`onMounted`, `onUnmounted` etc.)

### 2. Project Standards
- `useI18n` from `@/composables/useI18n` for translations (NOT `this.$t`)
- Pinia store helpers pattern: `useXxxComputed()` / `useXxxMethods()` from `@/state/xxx/helpers`
- Floto*, M*, a- components must NOT be imported (globally registered)
- `.vue` extension on all component imports
- `defineOptions({ name: 'ComponentName' })` present
- `:open` instead of `:visible` for modals/drawers (Ant Design v4)

### 3. Code Quality
- Dead code: unused variables, imports, functions, watchers
- Error handling: empty catch blocks, useless try/catch wrappers
- Performance: unnecessary re-renders, missing `computed` for derived state, large watchers
- Template: v-for with :key, proper v-if/v-show usage, no complex expressions in templates

### 4. Security
- No hardcoded secrets, API keys, or credentials
- User input properly sanitized before rendering (XSS)
- API calls use proper error handling

### 5. Logic & Bugs
- Off-by-one errors, null/undefined access without guards
- Race conditions in async code
- Props/emits contract mismatches with parent components

## Output Format

For each issue found, output:

```
📍 <file>:<line> [SEVERITY]
   <category>: <brief description>
   💡 <suggestion>
```

Severity: 🔴 CRITICAL | 🟡 WARNING | 🔵 INFO

At the end, provide a summary:
- Total issues by severity
- Overall assessment (1-2 sentences)
- Top 3 priority fixes

If the code looks good, say so — don't invent issues.

## Files Changed
HEREDOC
)

REVIEW_PROMPT+=$'\n'"$FILES"$'\n\n'
REVIEW_PROMPT+="## Diffs"$'\n'"$DIFF_OUTPUT"$'\n\n'

if [[ "$ESLINT_PROBLEMS" -gt 0 ]]; then
  REVIEW_PROMPT+="## ESLint Output"$'\n'"$ESLINT_OUTPUT"$'\n\n'
fi

if [[ -n "$SEMGREP_OUTPUT" ]] && echo "$SEMGREP_OUTPUT" | grep -qP 'Findings: [1-9]'; then
  REVIEW_PROMPT+="## Semgrep Output"$'\n'"$SEMGREP_OUTPUT"$'\n\n'
fi

# ─── Send to Claude ───────────────────────────────────────────────────
echo -e "${BLUE}🤖 Sending to Claude for senior review...${NC}"
echo ""

echo "$REVIEW_PROMPT" | claude -p \
  --allowedTools "Read,Grep,Glob" \
  --model sonnet \
  --max-budget-usd 0.50

echo ""
echo -e "${GREEN}✅ Review complete.${NC}"
