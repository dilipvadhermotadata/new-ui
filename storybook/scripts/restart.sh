#!/usr/bin/env bash
# Restart the Storybook dev server on port 6010 (Windows/Git Bash), logging to sb.log.
cd "$(dirname "$0")/.."
for p in $(netstat -ano | grep ":6010 .*LISTENING" | awk '{print $5}' | sort -u); do taskkill //PID "$p" //F //T >/dev/null 2>&1; done
sleep 1
rm -rf node_modules/.cache/storybook node_modules/.vite sb.log
(npx storybook dev -p 6010 --ci > sb.log 2>&1 &)
until grep -qiE "Storybook ready|exited with an error" sb.log 2>/dev/null; do sleep 1; done
grep -qi "exited with an error" sb.log && { sed 's/\x1b\[[0-9;]*m//g' sb.log | tail -30; exit 1; }
echo "Storybook running at http://localhost:6010"
