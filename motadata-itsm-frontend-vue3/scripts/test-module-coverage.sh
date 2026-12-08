#!/bin/bash
# ─────────────────────────────────────────────────────────
# Module Test Coverage Runner
# ─────────────────────────────────────────────────────────
# Usage:
#   ./scripts/test-module-coverage.sh <module-name>
#
# Examples:
#   ./scripts/test-module-coverage.sh contracts
#   ./scripts/test-module-coverage.sh auth
#   ./scripts/test-module-coverage.sh support-portal
#   ./scripts/test-module-coverage.sh purchase
# ─────────────────────────────────────────────────────────

MODULE_NAME="$1"

if [ -z "$MODULE_NAME" ]; then
  echo "Usage: ./scripts/test-module-coverage.sh <module-name>"
  echo ""
  echo "Available modules with tests:"
  for dir in src/modules/*/; do
    if [ -d "${dir}__tests__" ]; then
      name=$(basename "$dir")
      count=$(find "${dir}__tests__" -name "*.test.js" | wc -l | tr -d ' ')
      echo "  $name  ($count test files)"
    fi
  done
  exit 1
fi

MODULE_PATH="src/modules/$MODULE_NAME"
TEST_PATH="$MODULE_PATH/__tests__"

if [ ! -d "$MODULE_PATH" ]; then
  echo "Error: Module '$MODULE_NAME' not found at $MODULE_PATH"
  exit 1
fi

if [ -z "$(find "$MODULE_PATH" -type d -name __tests__ -print -quit)" ]; then
  echo "Error: No __tests__ directory found for module '$MODULE_NAME'"
  exit 1
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Module: $MODULE_NAME"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

npx vitest run "$MODULE_PATH" \
  --coverage \
  --coverage.include="$MODULE_PATH/**/*.js" \
  --coverage.include="$MODULE_PATH/**/*.vue" \
  --coverage.exclude="$TEST_PATH/**" \
  --coverage.exclude="$MODULE_PATH/TEST_PLAN.md" \
  --reporter=verbose
