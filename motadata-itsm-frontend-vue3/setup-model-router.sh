#!/bin/bash

# Claude Model Router Setup Script
# Run: bash setup-model-router.sh

set -e

echo "🚀 Claude Model Router Setup"
echo "=============================="
echo ""

# Check if rtk is installed
if ! command -v rtk &> /dev/null; then
    echo "⚠️  RTK not found. Installing RTK..."
    curl -fsSL https://rtk.sh | bash
    echo "✅ RTK installed successfully"
else
    echo "✅ RTK already installed"
fi

echo ""

# Create config directory if it doesn't exist
CONFIG_DIR="$HOME/.claude"

if [ -d "$CONFIG_DIR" ]; then
    echo "✅ Directory $CONFIG_DIR already exists"
else
    echo "📁 Creating $CONFIG_DIR..."
    mkdir -p "$CONFIG_DIR"
    echo "✅ Directory created"
fi

echo ""

# Create the model-router.json file
CONFIG_FILE="$CONFIG_DIR/model-router.json"

if [ -f "$CONFIG_FILE" ]; then
    echo "⚠️  $CONFIG_FILE already exists"
    echo "   Backing up to ${CONFIG_FILE}.bak"
    cp "$CONFIG_FILE" "${CONFIG_FILE}.bak"
fi

echo "📝 Creating/updating model-router.json..."

cat > "$CONFIG_FILE" << 'EOF'
{
  "$schema": "https://raw.githubusercontent.com/tzachbon/claude-model-router-hook/main/schema/model-router.schema.json",
  "action": "autoswitch",
  "thresholds": {
    "haiku_max_word_count": 60,
    "opus_word_count": 200,
    "opus_question_word_count": 100
  },
  "opus": {
    "keywords": ["plan", "architecture", "migrate", "refactor", "impact analysis", "design", "strategy"],
    "patterns": [".*migration.*", ".*planning.*", ".*audit.*module.*"]
  },
  "haiku": {
    "patterns": ["^(git|ls|find|grep|status|log).*"]
  }
}
EOF

echo "✅ Config created at $CONFIG_FILE"
echo ""

# Verify setup
if [ -f "$CONFIG_FILE" ]; then
    echo "✅ Configuration file verified"
    echo ""
    echo "📊 Current Configuration:"
    cat "$CONFIG_FILE" | jq '.' 2>/dev/null || cat "$CONFIG_FILE"
    echo ""
else
    echo "❌ Configuration file not found"
    exit 1
fi

# Check rtk version
echo ""
echo "🔍 RTK Version:"
rtk --version || echo "⚠️  Could not check RTK version"

echo ""
echo "=============================="
echo "✅ Setup Complete!"
echo ""
echo "Next steps:"
echo "1. Run: rtk gain          (show token savings)"
echo "2. Try: Plan the audit module migration"
echo "   (should auto-switch to Opus)"
echo "3. Try: git status"
echo "   (should stay on Haiku)"
echo ""
echo "Config location: $CONFIG_FILE"
echo ""
echo "To customize for your team, edit:"
echo "  $CONFIG_FILE"
echo ""
echo "For more info:"
echo "  https://github.com/reachingforthejack/rtk"
