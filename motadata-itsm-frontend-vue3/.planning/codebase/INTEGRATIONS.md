# External Integrations

**Analysis Date:** 2025-01-24

## APIs & External Services

**Backend API:**
- Custom ITSM Backend - Core functionality (Tickets, Assets, Admin, etc.)
  - SDK/Client: `axios` wrapper in `src/api/client.js`
  - Auth: Bearer token in `Authorization` header, stored in `auth.blob` in localStorage.

**Google SSO:**
- Google Identity Services - Used for single sign-on.
  - Implementation: `googleSSOLoginApi` in `src/modules/auth/auth-api.js`.

**Recaptcha:**
- Google reCAPTCHA v3 - Bot protection.
  - SDK/Client: `recaptcha-v3` package.

## Data Storage

**Databases:**
- Managed by Backend API - No direct frontend access to databases.

**File Storage:**
- Managed by Backend API - Frontend uses `file-saver` and `jspdf` for local file handling/generation.

**Caching:**
- Browser LocalStorage - Used for persisting auth state (`auth.blob`), user preferences, and session tokens.
- Vite Dev Server Cache - Used during development.

## Authentication & Identity

**Auth Provider:**
- Custom JWT-based Authentication
  - Implementation: `authStore` in `src/state/auth/authStore.js` and `src/api/client.js` for interceptors.
  - Multi-Factor Authentication (MFA) supported via `enrollMfaApi` and `validateTwoFactorAuthApi`.

## Monitoring & Observability

**Error Tracking:**
- Custom notification system - `errorNotification` from `@ui` used in `ApiClient`.

**Logs:**
- Console logging (suppressed in production).
- QA Tools: Interactive dashboard and knowledge graphs available in dev mode at `/qa-dashboard` and `/qa`.

## CI/CD & Deployment

**Hosting:**
- Static file hosting (target platform not explicitly specified, but `dist/` is generated).

**CI Pipeline:**
- Azure Pipelines - `azure-pipelines.yml` present.
- Qodo AI Pipelines - `qodo-ai-pipelines-1.yml` present.

## Environment Configuration

**Required env vars:**
- `VITE_BASE_URL` - Target URL for API proxying.
- `VUE_APP_DO_NOT_USE_CACHE` - Used in dev script.

**Secrets location:**
- `.env` files (not committed to git).

## Webhooks & Callbacks

**Incoming:**
- Socket.io / SockJS - Real-time updates via `socket.io-client` and `sockjs-client`.

**Outgoing:**
- None detected (standard REST API calls).

---

*Integration audit: 2025-01-24*
