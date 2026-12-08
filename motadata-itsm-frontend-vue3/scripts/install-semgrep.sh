#!/bin/bash
# Auto-install Semgrep into a project-local virtual environment.
# Runs automatically via npm's "prepare" script after `npm install`.
# No manual installation needed by any team member.

VENV_DIR=".venv-semgrep"
SEMGREP_BIN="$VENV_DIR/bin/semgrep"

# Skip if already installed and working
if [ -x "$SEMGREP_BIN" ] && "$SEMGREP_BIN" --version &>/dev/null; then
  echo "✓ Semgrep already installed ($("$SEMGREP_BIN" --version))"
  exit 0
fi

# Check for Python 3
PYTHON=""
for cmd in python3 python; do
  if command -v "$cmd" &>/dev/null && "$cmd" -c "import sys; assert sys.version_info >= (3, 8)" 2>/dev/null; then
    PYTHON="$cmd"
    break
  fi
done

if [ -z "$PYTHON" ]; then
  echo "⚠ Python 3.8+ not found. Semgrep pre-commit checks will be skipped."
  echo "  Install Python 3.8+ to enable Semgrep checks."
  exit 0  # Don't fail npm install
fi

echo "Installing Semgrep..."
"$PYTHON" -m venv "$VENV_DIR" 2>/dev/null
if [ $? -ne 0 ]; then
  echo "⚠ Could not create Python venv. Semgrep checks will be skipped."
  echo "  On Ubuntu/Debian, try: sudo apt install python3-venv"
  exit 0
fi

"$VENV_DIR/bin/pip" install --quiet semgrep 2>&1 | tail -3

if [ -x "$SEMGREP_BIN" ]; then
  echo "✓ Semgrep installed successfully ($("$SEMGREP_BIN" --version))"
else
  echo "⚠ Semgrep installation failed. Pre-commit checks will be skipped."
fi
