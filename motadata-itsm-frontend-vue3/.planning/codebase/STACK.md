# Technology Stack

**Analysis Date:** 2025-01-24

## Languages

**Primary:**
- JavaScript (ESM) - Core application logic, Vue components (`.vue`), state management, and utilities.

**Secondary:**
- CSS/Less - Styling, including Ant Design theme overrides and custom component styles (`src/design/`).
- HTML - Vue template syntax within `.vue` files and `index.html` entry point.

## Runtime

**Environment:**
- Node.js (Build-time and development environment)
- Browser (Production runtime)

**Package Manager:**
- npm
- Lockfile: `package-lock.json` present

## Frameworks

**Core:**
- Vue 3 (3.5.13) - Progressive JavaScript framework for building user interfaces.
- Ant Design Vue (4.2.6) - Enterprise-class UI components for Vue.
- Pinia (3.0.1) - State management library for Vue.

**Testing:**
- Vitest (3.0.8) - Vite-native unit test framework.
- Playwright (1.58.2) - End-to-end testing for modern web apps.
- Vue Test Utils (2.4.6) - Official unit testing utility library for Vue.

**Build/Dev:**
- Vite (6.2.0) - Next-generation frontend tooling for fast development and builds.
- Tailwind CSS (4.0.8) - Utility-first CSS framework.
- ESLint (10.0.3) & Prettier (3.8.1) - Linting and formatting.

## Key Dependencies

**Critical:**
- `vue-router` (4.5.0) - Official router for Vue.
- `vue-i18n` (11.1.1) - Internationalization plugin for Vue.
- `axios` (1.8.3) - Promise-based HTTP client for the browser and node.js.

**Infrastructure:**
- `lodash` & `lodash-es` - Utility library for common programming tasks.
- `moment` & `moment-timezone` - Parse, validate, manipulate, and display dates and times.
- `vee-validate` - Simple Vue.js input validation.

## Configuration

**Environment:**
- Configured via `.env` files (e.g., `.env`, `.env.e2e.example`).
- `loadEnv` from Vite is used in `vite.config.js`.
- Key configs: `VITE_BASE_URL` for API proxying.

**Build:**
- `vite.config.js`: Main build and dev server configuration.
- `jsconfig.json`: JavaScript path aliases and compiler options.
- `tailwind.config.js`: Tailwind CSS configuration.

## Platform Requirements

**Development:**
- Node.js and npm installed.
- Symlink to `motadata-ui-vue3` required for UI components.

**Production:**
- Modern browser support (ESM).
- Deployment target: Static file hosting (Nginx/Apache) serving the `dist/` directory, with API requests proxied to the backend.

---

*Stack analysis: 2025-01-24*
