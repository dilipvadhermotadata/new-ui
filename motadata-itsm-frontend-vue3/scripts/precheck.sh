#!/usr/bin/env bash
# Check-only version of pre-commit hook — runs on staged files without modifying them.

set -e

STAGED_JS_VUE=$(git diff --cached --name-only --diff-filter=ACM | grep -E '\.(js|vue)$' | grep '^src/' || true)
STAGED_ALL=$(git diff --cached --name-only --diff-filter=ACM | grep -E '\.(js|vue|json|css|less)$' | grep '^src/' || true)

if [ -z "$STAGED_ALL" ]; then
  echo "No staged files to check."
  exit 0
fi

EXIT_CODE=0

# ESLint (check only, no --fix)
if [ -n "$STAGED_JS_VUE" ]; then
  echo "Running ESLint..."
  npx eslint $STAGED_JS_VUE || EXIT_CODE=1
fi

# Prettier (check only)
echo "Running Prettier check..."
npx prettier --check $STAGED_ALL || EXIT_CODE=1

# Semgrep
SEMGREP_BIN=".venv-semgrep/bin/semgrep"
if [ -x "$SEMGREP_BIN" ] && [ -n "$STAGED_JS_VUE" ]; then
  echo "Running Semgrep migration checks..."
  $SEMGREP_BIN --config .semgrep/ --error $STAGED_JS_VUE || EXIT_CODE=1
elif [ ! -x "$SEMGREP_BIN" ]; then
  echo "Warning: Semgrep not installed. Skipping."
fi

exit $EXIT_CODE
