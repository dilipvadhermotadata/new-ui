# Codebase Structure

**Analysis Date:** 2025-01-24

## Directory Layout

```
[project-root]/
├── src/                # Source code
│   ├── api/            # Base API client and common interceptors
│   ├── assets/         # Static assets (images, icons, etc.)
│   ├── components/     # Global and base components (_base-*.vue)
│   ├── composables/    # Shared Vue composables
│   ├── config/         # Global configuration files
│   ├── constants/      # Application-wide constants
│   ├── data/           # Static data/JSON files
│   ├── design/         # Global styles (LESS/CSS)
│   ├── editor/         # Rich text editor implementation
│   ├── filters/        # Global Vue filters (Legacy support)
│   ├── i18n/           # Internationalization configuration
│   ├── js/             # General JS utilities
│   ├── locale/         # Translation files (JSON)
│   ├── mixins/         # Vue mixins (Legacy support)
│   ├── modules/        # Feature-based modules (Admin, Ticket, Asset, etc.)
│   ├── plugins/        # Vue plugin registrations
│   ├── router/         # Vue Router configuration
│   ├── state/          # Pinia stores and helpers
│   ├── tests/          # Test utilities and global tests
│   ├── utils/          # Helper functions and utilities
│   ├── views/          # Top-level views (Home, PageNotFound, etc.)
│   └── workers/        # Web workers
├── ui/                 # Symlinked UI library (motadata-ui-vue3)
├── e2e/                # Playwright end-to-end tests
├── docs/               # Documentation files
├── scripts/            # Build and utility scripts
├── public/             # Static public assets
└── tools/              # QA and developer tools
```

## Directory Purposes

**`src/modules/`:**
- Purpose: Contains all domain-specific logic and UI.
- Contains: Sub-directories for each module (e.g., `ticket`, `admin`, `asset`).
- Key files: `config.js`, `*-routes.js`, `*-api.js`, `views/`, `components/`.

**`src/state/`:**
- Purpose: Global state management.
- Contains: Folders for each state domain (e.g., `auth`, `preference`).
- Key files: `authStore.js`, `helpers.js`, `api.js`.

**`src/components/`:**
- Purpose: Global UI components and base building blocks.
- Contains: `_base-*.vue` components which are globally registered.
- Key files: `_globals.js` (registration logic).

**`src/api/`:**
- Purpose: HTTP communication layer.
- Contains: Axios client configuration.
- Key files: `client.js` (Interceptor and base config).

## Key File Locations

**Entry Points:**
- `src/main.js`: Application bootstrap.
- `src/App.vue`: Root Vue component.
- `index.html`: Main HTML entry.

**Configuration:**
- `vite.config.js`: Vite build/server config.
- `tailwind.config.js`: Tailwind CSS config.
- `package.json`: Dependencies and scripts.

**Core Logic:**
- `src/router/index.js`: Router initialization.
- `src/i18n.js`: Localization setup.
- `src/state/auth/authStore.js`: Authentication state.

**Testing:**
- `src/__tests__/`: Unit tests for core files.
- `e2e/`: Playwright E2E tests.
- `vitest.config.js`: Unit test configuration.

## Naming Conventions

**Files:**
- Vue Components: PascalCase (e.g., `CategorySelector.vue`) or kebab-case for base components (e.g., `_base-button.vue`).
- Scripts: kebab-case (e.g., `auth-api.js`, `helpers.js`).

**Directories:**
- kebab-case (e.g., `asset-management`, `user-groups`).

## Where to Add New Code

**New Feature Module:**
- Primary code: `src/modules/[module-name]/`
- Routes: `src/modules/[module-name]/[module-name]-routes.js` (and import in `src/modules/admin/admin-routes.js` if admin-related).
- Tests: `src/modules/[module-name]/__tests__/`

**New Component:**
- Global base component: `src/components/_base-[name].vue`
- Module component: `src/modules/[module]/components/`
- Shared component: `src/components/`

**Utilities:**
- Shared helpers: `src/utils/`
- Module-specific helpers: `src/modules/[module]/helpers/`

## Special Directories

**`ui/`:**
- Purpose: Points to the shared UI library.
- Generated: No (Symlinked).
- Committed: No (Managed via postinstall script).

**`dist/`:**
- Purpose: Compiled production build output.
- Generated: Yes.
- Committed: No.

---

*Structure analysis: 2025-01-24*
