#!/bin/bash
# scripts/ai-fix.sh - Auto-fix ESLint and Semgrep errors using Claude AI
#
# Usage:
#   npm run fix           # Fix errors in staged files only
#   npm run fix -- --all  # Fix errors in all src/ files

set -uo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
DIM='\033[2m'
NC='\033[0m'

# Logging helpers
log_debug() { echo -e "${DIM}   [debug] $*${NC}"; }
log_step()  { echo -e "${BLUE}── $* ──${NC}"; }
log_ok()    { echo -e "${GREEN}   ✔ $*${NC}"; }
log_warn()  { echo -e "${YELLOW}   ⚠ $*${NC}"; }
log_err()   { echo -e "${RED}   ✖ $*${NC}"; }
timestamp() { date '+%H:%M:%S'; }

START_TIME=$(date +%s)

# Ensure we're running from repo root (relative paths depend on it)
REPO_ROOT=$(git rev-parse --show-toplevel 2>/dev/null)
if [[ -n "$REPO_ROOT" && "$PWD" != "$REPO_ROOT" ]]; then
  echo -e "${YELLOW}⚠ Not in repo root. Changing directory: ${PWD} → ${REPO_ROOT}${NC}"
  cd "$REPO_ROOT"
fi

echo -e "${CYAN}▶ ai-fix started at $(timestamp)${NC}"
echo -e "${DIM}   working dir: $(pwd)${NC}"
echo -e "${DIM}   node: $(node --version 2>/dev/null || echo 'NOT FOUND')${NC}"
echo -e "${DIM}   npx:  $(which npx 2>/dev/null || echo 'NOT FOUND')${NC}"

SEMGREP_BIN=".venv-semgrep/bin/semgrep"
ERRORS_FILE=$(mktemp /tmp/ai-fix-errors.XXXXXX)
log_debug "temp errors file: $ERRORS_FILE"
trap "rm -f $ERRORS_FILE; log_debug 'cleaned up temp file'" EXIT

# ─── Determine target files ───────────────────────────────────────────
log_step "Determining target files"
log_debug "arg1='${1:-}'"

if [[ "${1:-}" == "--all" ]]; then
  FILES=$(find src -type f \( -name '*.js' -o -name '*.vue' \) | sort | tr '\n' ' ')
  echo -e "${CYAN}▶ Mode: all src/ files${NC}"
else
  log_debug "running: git diff --cached --name-only --diff-filter=ACM"
  RAW_STAGED=$(git diff --cached --name-only --diff-filter=ACM 2>&1 || true)
  log_debug "raw staged output (first 5 lines):"
  echo "$RAW_STAGED" | head -5 | while IFS= read -r line; do log_debug "  $line"; done

  FILES=$(echo "$RAW_STAGED" | grep -E '\.(js|vue)$' | grep '^src/' || true)
  if [[ -z "$FILES" ]]; then
    echo -e "${GREEN}✅ No staged .js/.vue files to check.${NC}"
    log_debug "exit 0 — nothing to do"
    exit 0
  fi
  echo -e "${CYAN}▶ Mode: staged files only${NC}"
fi

FILE_COUNT=$(echo "$FILES" | wc -w)
echo -e "${CYAN}▶ Checking ${FILE_COUNT} file(s)${NC}"
log_debug "file list:"
echo "$FILES" | tr ' ' '\n' | while IFS= read -r f; do [[ -n "$f" ]] && log_debug "  $f"; done
echo ""

# ─── Run ESLint ────────────────────────────────────────────────────────
log_step "Running ESLint [1/2]"
ESLINT_START=$(date +%s)
log_debug "command: npx eslint --no-fix <${FILE_COUNT} files>"

ESLINT_OUTPUT=$(npx eslint --no-fix $FILES 2>&1 || true)
ESLINT_EXIT=$?
ESLINT_END=$(date +%s)
ESLINT_DURATION=$((ESLINT_END - ESLINT_START))

log_debug "eslint exited with code ${ESLINT_EXIT} in ${ESLINT_DURATION}s"
log_debug "eslint output length: $(echo "$ESLINT_OUTPUT" | wc -l) lines"

ESLINT_PROBLEMS=$(echo "$ESLINT_OUTPUT" | grep -oP '\d+ problem' | grep -oP '\d+' || echo "0")

if [[ "$ESLINT_PROBLEMS" -gt 0 ]]; then
  log_err "Found ${ESLINT_PROBLEMS} ESLint problem(s) (${ESLINT_DURATION}s)"
  # Show which rules are failing
  log_debug "failing rules:"
  echo "$ESLINT_OUTPUT" | grep -oP '\S+\s+\S+\s+(error|warning)\s+\K\S+' | sort | uniq -c | sort -rn | while IFS= read -r line; do
    log_debug "  $line"
  done
  # Show which files have errors
  log_debug "files with errors:"
  echo "$ESLINT_OUTPUT" | grep -E '^\S+\.(js|vue)$' | while IFS= read -r line; do
    log_debug "  $line"
  done
  echo "=== ESLint Errors ===" >> "$ERRORS_FILE"
  echo "$ESLINT_OUTPUT" >> "$ERRORS_FILE"
  echo "" >> "$ERRORS_FILE"
else
  log_ok "No ESLint problems (${ESLINT_DURATION}s)"
fi

# ─── Run Semgrep ───────────────────────────────────────────────────────
log_step "Running Semgrep [2/2]"
if [[ -x "$SEMGREP_BIN" ]]; then
  log_debug "semgrep binary: $SEMGREP_BIN ($(${SEMGREP_BIN} --version 2>/dev/null || echo 'version unknown'))"
  log_debug "semgrep config dir: .semgrep/"
  log_debug "semgrep rules found: $(find .semgrep/ -name '*.yml' -o -name '*.yaml' 2>/dev/null | wc -l) rule file(s)"

  SEMGREP_START=$(date +%s)
  SEMGREP_OUTPUT=$($SEMGREP_BIN --config .semgrep/ --error $FILES 2>&1 || true)
  SEMGREP_EXIT=$?
  SEMGREP_END=$(date +%s)
  SEMGREP_DURATION=$((SEMGREP_END - SEMGREP_START))

  log_debug "semgrep exited with code ${SEMGREP_EXIT} in ${SEMGREP_DURATION}s"
  log_debug "semgrep output length: $(echo "$SEMGREP_OUTPUT" | wc -l) lines"

  SEMGREP_FINDINGS=$(echo "$SEMGREP_OUTPUT" | grep -oP 'Findings: \K\d+' || echo "0")

  if [[ "$SEMGREP_FINDINGS" -gt 0 ]]; then
    log_err "Found ${SEMGREP_FINDINGS} Semgrep finding(s) (${SEMGREP_DURATION}s)"
    # Show which rules triggered
    log_debug "triggered rules:"
    echo "$SEMGREP_OUTPUT" | grep -oP '^\S+:.+rule:\K\S+' | sort | uniq -c | sort -rn 2>/dev/null | while IFS= read -r line; do
      log_debug "  $line"
    done
    echo "=== Semgrep Errors ===" >> "$ERRORS_FILE"
    echo "$SEMGREP_OUTPUT" >> "$ERRORS_FILE"
    echo "" >> "$ERRORS_FILE"
  else
    log_ok "No Semgrep findings (${SEMGREP_DURATION}s)"
  fi
else
  log_warn "Semgrep not installed at '${SEMGREP_BIN}', skipping (run 'npm run prepare')"
  log_debug "checking if binary exists but is not executable:"
  if [[ -f "$SEMGREP_BIN" ]]; then
    log_debug "  file exists but lacks +x permission — run: chmod +x $SEMGREP_BIN"
  else
    log_debug "  file does not exist"
  fi
fi

# ─── Check if any errors were found ───────────────────────────────────
ERRORS_SIZE=$(wc -c < "$ERRORS_FILE")
log_debug "errors file size: ${ERRORS_SIZE} bytes"

if [[ ! -s "$ERRORS_FILE" ]]; then
  echo ""
  log_ok "All checks passed — nothing to fix!"
  TOTAL_TIME=$(( $(date +%s) - START_TIME ))
  echo -e "${DIM}   total time: ${TOTAL_TIME}s${NC}"
  exit 0
fi

ERRORS_LINES=$(wc -l < "$ERRORS_FILE")
echo ""
echo -e "${YELLOW}── Errors found (${ERRORS_LINES} lines, ${ERRORS_SIZE} bytes) ──${NC}"
cat "$ERRORS_FILE"
echo -e "${YELLOW}──────────────────────────────────────────────────${NC}"
echo ""
echo -e "${BLUE}🤖 Sending to Claude for auto-fix...${NC}"
echo ""

# ─── Build prompt and call Claude ──────────────────────────────────────
PROMPT=$(cat <<'PROMPT_HEADER'
You are fixing lint and migration errors in a Vue 3 codebase. Read each file that has errors, understand the error, and fix it using the Edit tool.

IMPORTANT RULES:
- ONLY fix what is reported — do NOT refactor or add unrelated changes
- For 'no-unused-vars': remove the unused import/variable entirely if it is not used anywhere in the file
- For 'no-unused-vars' on catch(error): remove the parameter or use catch without parameter — catch { ... }
- For 'no-useless-catch' (try/catch that just re-throws): remove the try/catch wrapper entirely, keep only the inner code with its original indentation
- For Semgrep 'no-import-floto-components': remove the import line (component is globally registered)
- For Semgrep 'no-import-m-components': remove the import line (component is globally available)
- For Semgrep 'no-visible-prop-use-open': replace :visible= with :open=
- For Semgrep 'missing-vue-extension': add .vue extension to the import path
- For Semgrep 'no-tilde-css-imports': remove the ~ prefix from the import path
- For Semgrep 'no-this-dollar-t': replace this.$t/$tc with useI18n composable
- For Semgrep 'no-vuex-state-imports': replace with Pinia store helper pattern
- For Semgrep 'no-vue-filter': replace with computed property or helper function
- For Semgrep 'no-this-emit-in-setup': use defineEmits pattern

After fixing, briefly list what you changed.

ERRORS TO FIX:
PROMPT_HEADER
)

PROMPT+=$'\n'
PROMPT+=$(cat "$ERRORS_FILE")

PROMPT_SIZE=${#PROMPT}
log_debug "prompt size: ${PROMPT_SIZE} chars"
log_debug "claude command: claude -p --allowedTools 'Read,Edit,Glob,Grep' --model sonnet"

# Check claude CLI is available
if ! command -v claude &>/dev/null; then
  log_err "claude CLI not found in PATH"
  log_debug "PATH=$PATH"
  echo -e "${YELLOW}Install claude CLI: npm install -g @anthropic-ai/claude-code${NC}"
  exit 1
fi
log_debug "claude binary: $(which claude) ($(claude --version 2>/dev/null || echo 'version unknown'))"

CLAUDE_START=$(date +%s)
echo "$PROMPT" | claude -p \
  --allowedTools "Read,Edit,Glob,Grep" \
  --model sonnet

CLAUDE_EXIT=$?
CLAUDE_END=$(date +%s)
CLAUDE_DURATION=$((CLAUDE_END - CLAUDE_START))

if [[ $CLAUDE_EXIT -ne 0 ]]; then
  echo ""
  log_err "Claude exited with code ${CLAUDE_EXIT} after ${CLAUDE_DURATION}s"
  case $CLAUDE_EXIT in
    1)   log_debug "exit 1 — general error (check Claude output above)" ;;
    2)   log_debug "exit 2 — invalid arguments or config" ;;
    124) log_debug "exit 124 — timeout" ;;
    125) log_debug "exit 125 — budget exceeded ($0.50 limit)" ;;
    126) log_debug "exit 126 — command not executable" ;;
    127) log_debug "exit 127 — command not found" ;;
    130) log_debug "exit 130 — interrupted (Ctrl+C)" ;;
    *)   log_debug "exit $CLAUDE_EXIT — unknown exit code" ;;
  esac
  echo -e "${YELLOW}You may need to fix the remaining errors manually.${NC}"
  exit 1
fi
log_ok "Claude finished in ${CLAUDE_DURATION}s"

# ─── Verify fixes ─────────────────────────────────────────────────────
echo ""
log_step "Verifying fixes"

REMAINING=0

log_debug "re-running ESLint on same ${FILE_COUNT} file(s)..."
VERIFY_START=$(date +%s)
ESLINT_RECHECK=$(npx eslint --no-fix $FILES 2>&1 || true)
ESLINT_REMAINING=$(echo "$ESLINT_RECHECK" | grep -oP '\d+ problem' | grep -oP '\d+' || echo "0")

if [[ "$ESLINT_REMAINING" -gt 0 ]]; then
  log_warn "ESLint: ${ESLINT_REMAINING} problem(s) remaining (was ${ESLINT_PROBLEMS})"
  log_debug "remaining ESLint errors:"
  echo "$ESLINT_RECHECK" | grep -E '(error|warning)' | head -20 | while IFS= read -r line; do
    log_debug "  $line"
  done
  REMAINING=$((REMAINING + ESLINT_REMAINING))
else
  log_ok "ESLint: all clear (was ${ESLINT_PROBLEMS} problem(s))"
fi

if [[ -x "$SEMGREP_BIN" ]]; then
  log_debug "re-running Semgrep..."
  SEMGREP_RECHECK=$($SEMGREP_BIN --config .semgrep/ --error $FILES 2>&1 || true)
  SEMGREP_REMAINING=$(echo "$SEMGREP_RECHECK" | grep -oP 'Findings: \K\d+' || echo "0")

  if [[ "$SEMGREP_REMAINING" -gt 0 ]]; then
    log_warn "Semgrep: ${SEMGREP_REMAINING} finding(s) remaining (was ${SEMGREP_FINDINGS:-0})"
    log_debug "remaining Semgrep findings:"
    echo "$SEMGREP_RECHECK" | grep -E '(error|warning|rule)' | head -20 | while IFS= read -r line; do
      log_debug "  $line"
    done
    REMAINING=$((REMAINING + SEMGREP_REMAINING))
  else
    log_ok "Semgrep: all clear (was ${SEMGREP_FINDINGS:-0} finding(s))"
  fi
fi

VERIFY_END=$(date +%s)
VERIFY_DURATION=$((VERIFY_END - VERIFY_START))
TOTAL_TIME=$(( $(date +%s) - START_TIME ))

echo ""
if [[ "$REMAINING" -gt 0 ]]; then
  log_warn "${REMAINING} issue(s) remain after auto-fix. Run 'npm run fix' again or fix manually."
  log_debug "fixed: $((ESLINT_PROBLEMS + ${SEMGREP_FINDINGS:-0} - REMAINING)) / $((ESLINT_PROBLEMS + ${SEMGREP_FINDINGS:-0})) issues"
  echo -e "${DIM}   verify: ${VERIFY_DURATION}s | total: ${TOTAL_TIME}s${NC}"
  exit 1
else
  log_ok "All errors fixed successfully!"
  echo -e "${DIM}   verify: ${VERIFY_DURATION}s | total: ${TOTAL_TIME}s${NC}"

  # Re-stage fixed files if we were checking staged files
  if [[ "${1:-}" != "--all" ]]; then
    log_debug "re-staging fixed files..."
    echo "$FILES" | tr ' ' '\n' | xargs git add
    log_ok "Fixed files re-staged"
  fi
fi
