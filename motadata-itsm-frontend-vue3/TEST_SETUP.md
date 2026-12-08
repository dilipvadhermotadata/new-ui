# Test Setup & Configuration Guide

> **IMPORTANT:** The test infrastructure requires **exact versions** listed below. Other versions have known bugs that cause all tests to fail. Read this document fully before setting up.

## Prerequisites

### Node.js Version (CRITICAL)

- **Required: Node.js v24.5.0** (NOT v24.6.x — has a VM module bug that breaks `vmThreads` pool)
- Install via nvm: `nvm install v24.5.0 && nvm alias default v24.5.0`
- `.nvmrc` is set to `v24.5.0` — run `nvm use` in the project root

> **Why not v24.6?** Node v24.6.0 introduced a regression ([nodejs/node#59480](https://github.com/nodejs/node/issues/59480)) where `vmThreads` pool crashes with `Error: module is already linked`. v24.5.0 does not have this issue.

### Package Installation (Clean Setup)

```bash
# 1. Switch to correct Node version
nvm use

# 2. Remove existing node_modules and lock file for a clean slate
rm -rf node_modules package-lock.json

# 3. Fresh install
npm install --f
```

> **Why clean install?** The `node_modules` folder contains native binaries (e.g., esbuild) compiled for a specific Node version. Switching Node versions without reinstalling causes `Error: spawn ENOENT` or esbuild crashes. Always delete `node_modules` and `package-lock.json` when changing Node versions.

---

## Configuration Details

### vitest.config.js

| Setting | Value | Why |
|---------|-------|-----|
| `pool` | `vmThreads` | 2x faster than `threads`/`forks` — shares V8 context between workers |
| `maxThreads` | 12 | Uses most CPU cores without overwhelming memory |
| `minThreads` | 4 | Keeps minimum workers alive for fast startup |
| `environment` | `jsdom` | Default — provides browser APIs (window, document, localStorage) |
| `css` | `false` | Skips CSS processing for speed |
| `globals` | `true` | `describe`, `it`, `expect` available without imports |

### Key Dependencies Added

| Package | Version | Purpose |
|---------|---------|---------|
| `@tiptap/suggestion` | latest | Peer dep of `@tiptap/extension-mention` — `vmThreads` resolves ESM eagerly and exposes missing peer deps |
| `@tiptap/extension-table` | latest | Peer dep of `@tiptap/extension-table-cell` |

### Mock Files (src/tests/mocks/)

| File | Mocks |
|------|-------|
| `cytoscape.js` | Cytoscape graph library — heavy DOM dependency not needed in tests |
| `cytoscape-plugin.js` | Cytoscape plugins (dagre, panzoom, node-html-label) |

These are aliased in `vitest.config.js` under `test.alias` so any test importing `cytoscape` gets the lightweight mock instead of the real library.
