<!-- refreshed: 2025-01-24 -->
# Architecture

**Analysis Date:** 2025-01-24

## System Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                      UI Layer (Vue 3)                       │
├──────────────────┬──────────────────┬───────────────────────┤
│   Base Components│  Feature Modules │   UI Library (symlink)│
│  `src/components`│  `src/modules`   │   `ui/`               │
└────────┬─────────┴────────┬─────────┴──────────┬────────────┘
         │                  │                     │
         ▼                  ▼                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    Business Logic Layer                     │
│         `src/state` (Pinia), `src/composables`              │
└─────────────────────────────────────────────────────────────┐
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│                    API / Data Layer                         │
│         `src/api` (Axios Client), `src/utils`               │
└─────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│                    ITSM Backend API                         │
└─────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| `Floto*` | Global base components (Buttons, Modals, Forms) | `src/components/_base-*.vue` |
| `M*` | UI Library components from symlinked package | `ui/components/` |
| `AdminPage` | Base wrapper for admin sub-module pages | `src/components/_base-admin-page.vue` |
| Feature Modules | Domain-specific logic, views, and routes | `src/modules/` |
| Pinia Stores | Global state management | `src/state/` |
| Store Helpers | Encapsulated state access for components | `src/state/*/helpers.js` |
| ApiClient | HTTP request/response handling and interception | `src/api/client.js` |

## Pattern Overview

**Overall:** Modular Monolith (Frontend) with Component-Based Architecture.

**Key Characteristics:**
- **Layered Separation:** Clear distinction between UI, state management, and API layers.
- **Module-Based Routing:** Routes are defined within feature modules and aggregated.
- **Store Helper Pattern:** Components consume state via helper functions rather than direct store imports.

## Layers

**UI Layer:**
- Purpose: Rendering the user interface and handling user interactions.
- Location: `src/modules/`, `src/components/`, `ui/`.
- Contains: `.vue` files, styles, assets.
- Depends on: State Layer, Composables.
- Used by: End Users.

**State Layer:**
- Purpose: Managing application-wide state (Auth, Preferences, Module data).
- Location: `src/state/`.
- Contains: Pinia stores and helper functions.
- Depends on: API Layer.
- Used by: UI Layer.

**API Layer:**
- Purpose: Communication with the backend services.
- Location: `src/api/`.
- Contains: Axios client configuration and interceptors.
- Depends on: Utils.
- Used by: State Layer, UI Layer (via module-api.js).

## Data Flow

### Primary Request Path

1. **User Action:** User clicks "Login" in `src/modules/auth/views/login.vue`.
2. **Method Call:** `login()` method in `authStore.js` is called via `useAuthMethods()` helper.
3. **API Execution:** `authStore` calls `loginApi` in `src/modules/auth/auth-api.js`.
4. **Network Request:** `ApiClient` in `src/api/client.js` executes the request.
5. **State Update:** `authStore` updates its state with the received token and user info.
6. **UI Refresh:** Reactive properties from `useAuthComputed()` trigger re-renders in components.

### Navigation Flow

1. **Route Trigger:** User clicks a module in the sidebar.
2. **Router Match:** `src/router/index.js` matches the path to a module route (e.g., `src/modules/ticket/ticket-routes.js`).
3. **Component Mount:** The module's `main.vue` (e.g., `src/modules/admin/views/main.vue`) and the specific view (e.g., `list.vue`) are mounted.
4. **Data Fetch:** `onMounted` hook calls API functions to populate the view.

**State Management:**
- Handled via Pinia stores located in `src/state/`.
- Persisted to LocalStorage via `auth.blob` for authentication survival.

## Key Abstractions

**Base Components (`Floto*`):**
- Purpose: Reusable, standardized UI elements.
- Examples: `_base-button.vue` (`FlotoButton`), `_base-modal.vue` (`FlotoModal`).
- Pattern: Global registration via `src/components/_globals.js`.

**Store Helpers:**
- Purpose: Decoupling components from Pinia's internal store structure.
- Examples: `src/state/auth/helpers.js`.
- Pattern: `useXxxComputed()` for state/getters, `useXxxMethods()` for actions.

## Entry Points

**`src/main.js`:**
- Location: `src/main.js`
- Triggers: Initial application load.
- Responsibilities: App initialization, plugin registration (Pinia, Router, i18n, UI), global component registration.

**`src/App.vue`:**
- Location: `src/App.vue`
- Triggers: Mounted by `main.js`.
- Responsibilities: Root layout, routing outlet (`RouterView`).

## Architectural Constraints

- **Single-Threaded:** Standard browser event loop.
- **Global state:** Managed exclusively via Pinia; some legacy state in `window` or `localStorage` during migration.
- **Import Rules:** Tiers 1-3 components (`Floto*`, `M*`, `a-*`) must NEVER be imported directly; local components MUST include `.vue` extension.

## Anti-Patterns

### Direct Store Import

**What happens:** Importing `useAuthStore` directly in a component instead of using `useAuthComputed()`.
**Why it's wrong:** Breaks the abstraction layer and makes refactoring harder.
**Do this instead:** Use `import { useAuthComputed } from '@/state/auth/helpers'`.

### Missing breadcrumbKey

**What happens:** Defining an admin child route without `breadcrumbKey` in meta.
**Why it's wrong:** Causes `t(undefined)` crashes in `AdminPage`.
**Do this instead:** Add `breadcrumbKey: config.name` to route meta.

## Error Handling

**Strategy:** Centralized interception with UI feedback.

**Patterns:**
- **API Interceptor:** `src/api/client.js` handles non-2xx responses and shows notifications.
- **Local Handling:** Components use `try...catch` for specific logic error recovery.

## Cross-Cutting Concerns

**Logging:** Handled via custom utility if needed; otherwise standard console.
**Validation:** Handled via `vee-validate` and rules in `src/validations.js`.
**Authentication:** Managed by `authStore` and enforced by router guards and API interceptors.

---

*Architecture analysis: 2025-01-24*
