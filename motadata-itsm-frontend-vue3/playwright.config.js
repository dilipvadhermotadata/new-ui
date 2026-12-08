import { defineConfig, devices } from '@playwright/test'
import fs from 'node:fs'

// Load E2E env variables.
//   1. `.env.e2e`         — your personal config (gitignored). Wins if present.
//   2. `.env.e2e.example` — committed template; honoured as a fallback so users
//                           who just edit the example file (without copying)
//                           still get their values applied.
// Uses Node's built-in env-file loader (Node 20.12+ / 22+) — no `dotenv` dep.
try {
  if (fs.existsSync('.env.e2e')) {
    process.loadEnvFile('.env.e2e')
  } else if (fs.existsSync('.env.e2e.example')) {
    process.loadEnvFile('.env.e2e.example')
  }
} catch {
  // best-effort — falls back to process.env / constants.js defaults
}

const baseURL = process.env.E2E_BASE_URL || 'http://localhost:3001'
const isRemote = !!process.env.E2E_BASE_URL

export default defineConfig({
  // testDir is project root so we can also discover module-colocated specs
  // at `src/modules/<module>/e2e/`. Each project's `testMatch` narrows
  // discovery to its own file patterns, so there is no leakage.
  testDir: '.',
  testIgnore: [
    '**/node_modules/**',
    '**/dist/**',
    '**/coverage/**',
    '**/.git/**',
    '**/playwright-report/**',
    '**/test-results/**',
    // Exclude Vitest unit tests + colocated component .spec.js files.
    'src/**/__tests__/**',
    'src/**/*.test.js',
    'src/**/*.test.ts',
  ],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL,
    // Remote QA servers are reached over HTTPS on bare IPs with self-signed
    // certs — accept them so navigation isn't blocked by ERR_CERT_AUTHORITY_INVALID.
    ignoreHTTPSErrors: true,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },
  timeout: 120 * 1000,
  projects: [
    // ── Auth Setup: performs login and saves state ──────────────────────────
    {
      name: 'auth-setup',
      testMatch: /auth\.setup\.js/,
      use: { ...devices['Desktop Chrome'] },
    },

    // ── Guest Tests: no authentication needed (login, signup, forgot-pw) ───
    {
      name: 'guest',
      testMatch:
        /\/auth\/.*\.spec\.js|ticket-access-control\.spec\.js|my-tasks-access-control\.spec\.js|packages-access-control\.spec\.js|reports-access-control\.spec\.js|dashboard-access-control\.spec\.js|tenant-registration-(smoke|i18n|settings-form|activate)\.spec\.js|serviceops-setup-access-control\.spec\.js|ai-studio-access-control\.spec\.js|ai-knowledge-access-control\.spec\.js|print-template-access-control\.spec\.js|knowledge-access-control\.spec\.js|ticket-change-access-control\.spec\.js|ticket-problem-access-control\.spec\.js|ticket-release-access-control\.spec\.js|request-management-access-control\.spec\.js|change-management-access-control\.spec\.js|change-model-access-control\.spec\.js|release-management-access-control\.spec\.js|service-catalog-access-control\.spec\.js|sla-access-control\.spec\.js|business-hours-access-control\.spec\.js|business-service-access-control\.spec\.js|calendar-access-control\.spec\.js|category-access-control\.spec\.js|status-access-control\.spec\.js|response-template-access-control\.spec\.js|user-survey-access-control\.spec\.js|user-survey-response-access-control\.spec\.js|support-portal-gaps-access-control\.spec\.js|templates-access-control\.spec\.js|user-groups-access-control\.spec\.js|users-access-control\.spec\.js|user-sessions-access-control\.spec\.js|patch-access-control\.spec\.js|patch-management-access-control\.spec\.js|vulnerability-access-control\.spec\.js|vulnerability-management-access-control\.spec\.js|remote-deployment-access-control\.spec\.js|vulnerability-patch-view-access-control\.spec\.js|vulnerability-endpoint-scope-access-control\.spec\.js|registry-template-access-control\.spec\.js|admin-access-control\.spec\.js|computer-access-control\.spec\.js|form-access-control\.spec\.js|form-rules-access-control\.spec\.js|new-setup-access-control\.spec\.js|custom-rules-access-control\.spec\.js|digital-signature-access-control\.spec\.js|auto-task-create-access-control\.spec\.js|auto-ticket-create-access-control\.spec\.js|auto-assignment-access-control\.spec\.js|scenario-access-control\.spec\.js|chat-manager-access-control\.spec\.js|smart-suggestion-access-control\.spec\.js|organization-access-control\.spec\.js|roles-access-control\.spec\.js|workflow-definition-access-control\.spec\.js|advanced-workflow-access-control\.spec\.js|\/asset-access-control\.spec\.js|\/asset-management-access-control\.spec\.js|\/cmdb-access-control\.spec\.js|\/it-infrastructure-access-control\.spec\.js|\/software-license-access-control\.spec\.js|\/contract-management-access-control\.spec\.js|\/product-setup-access-control\.spec\.js|\/purchase-access-control\.spec\.js|\/purchase-management-access-control\.spec\.js|\/access-scope-access-control\.spec\.js|\/integration-access-control\.spec\.js/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'authenticated',
      testMatch:
        /\/(authenticated|my-requests|request-detail|create-request|my-assets|my-ci|my-approvals|my-changes|my-team|projects|my-tasks|chat-history|csv-import|contract-list|contract-create|contract-detail|contract-crud|contract-bulk-actions|ticket-request-list|ticket-request-create|ticket-request-detail|ticket-bulk-actions|ticket-request-search|ticket-request-status-flow|ticket-request-assignment|ticket-request-views|ticket-request-detail-tabs|ticket-problem-crud|ticket-change-crud|ticket-bulk-execute|ticket-smoke|ticket-release-crud|ticket-feedback|ticket-change-schedule-conflict|my-tasks-smoke|my-tasks-list|my-tasks-create|my-tasks-detail|my-tasks-i18n|packages-smoke|packages-list|packages-create|packages-detail|packages-i18n|packages-search|reports-smoke|reports-list|reports-create|reports-detail|reports-i18n|reports-search|dashboard-smoke|dashboard-i18n|dashboard-dashboard-widgets|serviceops-setup-smoke|serviceops-setup-i18n|serviceops-setup-wizard-steps|ai-studio-smoke|ai-studio-list|ai-studio-detail|ai-studio-search|ai-studio-i18n|ai-studio-text-intelligence|ai-studio-governance|ai-knowledge-smoke|ai-knowledge-list|ai-knowledge-detail|ai-knowledge-collection|ai-knowledge-i18n|ai-knowledge-search|ai-knowledge-views|print-template-smoke|print-template-list|print-template-create|print-template-detail|print-template-i18n|print-template-search|knowledge-smoke|knowledge-list|knowledge-create|knowledge-detail|knowledge-i18n|knowledge-search|project-smoke|project-list|project-create|project-detail|project-i18n|project-search|project-access-control|project-edit-planning|project-detail-tabs|my-tasks-views|my-tasks-search|my-team-smoke|my-team-access-control|my-team-i18n|my-team-list|my-team-search|my-team-drawers|my-approval-smoke|my-approval-access-control|my-approval-i18n|my-approval-list|my-approval-detail|my-approval-search|project-management-smoke|project-management-access-control|project-management-i18n|project-management-settings-form|approval-smoke|approval-access-control|approval-i18n|approval-list|approval-create|approval-edit|patch-smoke|patch-list|patch-create|patch-detail|patch-i18n|patch-search|patch-sub-lists|patch-management-smoke|patch-management-i18n|patch-management-settings-form|patch-management-deployment-policy|patch-management-computer-groups|patch-management-api-integration|vulnerability-smoke|vulnerability-list|vulnerability-detail|vulnerability-i18n|vulnerability-search|vulnerability-management-smoke|vulnerability-management-i18n|vulnerability-management-settings-form|remote-deployment-smoke|remote-deployment-list|remote-deployment-create|remote-deployment-detail|remote-deployment-i18n|remote-deployment-search|vulnerability-patch-view-smoke|vulnerability-patch-view-list|vulnerability-patch-view-detail|vulnerability-patch-view-i18n|vulnerability-patch-view-search|vulnerability-endpoint-scope-smoke|vulnerability-endpoint-scope-list|vulnerability-endpoint-scope-i18n|vulnerability-endpoint-scope-search|registry-template-smoke|registry-template-list|registry-template-create|registry-template-i18n|admin-smoke|admin-landing|admin-i18n|computer-smoke|computer-list|computer-detail|computer-i18n|computer-search|form-smoke|form-i18n|form-rules-smoke|form-rules-i18n|form-rules-list|execution-lum|new-setup-smoke|new-setup-i18n|new-setup-dashboard|custom-rules-smoke|custom-rules-i18n|custom-rules-list|ticket-list|ticket-create|ticket-detail|ticket-i18n|ticket-search|ticket-views|ticket-change-smoke|ticket-change-i18n|ticket-change-list|ticket-change-create|ticket-change-detail|ticket-change-search|ticket-problem-smoke|ticket-problem-i18n|ticket-problem-list|ticket-problem-create|ticket-problem-detail|ticket-problem-search|ticket-release-smoke|ticket-release-i18n|ticket-release-list|ticket-release-create|ticket-release-detail|ticket-release-search|request-management-smoke|request-management-i18n|request-management-settings-form|change-management-smoke|change-management-i18n|change-management-settings-form|change-model-smoke|change-model-i18n|change-model-list|change-model-create|change-model-edit|change-model-search|release-management-smoke|release-management-i18n|release-management-settings-form|service-catalog-smoke|service-catalog-i18n|service-catalog-list|service-catalog-create|service-catalog-edit|service-catalog-search|sla-smoke|sla-i18n|sla-list|sla-create|sla-edit|business-hours-smoke|business-hours-i18n|business-hours-list|business-hours-create|business-hours-edit|business-service-smoke|business-service-i18n|business-service-list|business-service-create|calendar-smoke|calendar-i18n|calendar-view|category-smoke|category-i18n|category-tree|category-create|status-smoke|status-i18n|status-list|status-create|response-template-smoke|response-template-i18n|response-template-list|response-template-create|user-survey-smoke|user-survey-i18n|user-survey-list|user-survey-create|user-survey-detail|user-survey-search|user-survey-schedule|user-survey-response-smoke|user-survey-response-i18n|user-survey-response-form-load|email-notification-smoke|email-notification-access-control|email-notification-i18n|email-notification-list|email-notification-edit|event-notifications-smoke|event-notifications-access-control|event-notifications-i18n|event-notifications-list|event-notifications-edit|event-notifications-sms|support-console-smoke|support-console-access-control|support-console-i18n|support-console-settings-form|support-portal-gaps-smoke|support-portal-gaps-i18n|support-portal-self-service-forms|support-portal-csv-batch|templates-smoke|templates-i18n|templates-list|templates-create|templates-edit|user-groups-smoke|user-groups-i18n|user-groups-list|user-groups-create|user-groups-edit|users-smoke|users-i18n|users-list|users-create|users-edit|users-search|user-sessions-smoke|user-sessions-i18n|user-sessions-tab|digital-signature-smoke|digital-signature-i18n|digital-signature-settings-form|auto-task-create-smoke|auto-task-create-i18n|auto-task-create-list|auto-task-create-create|auto-ticket-create-smoke|auto-ticket-create-i18n|auto-ticket-create-list|auto-ticket-create-create|auto-assignment-smoke|auto-assignment-i18n|auto-assignment-settings-form|scenario-smoke|scenario-i18n|scenario-list|scenario-create|chat-manager-smoke|chat-manager-i18n|smart-suggestion-smoke|smart-suggestion-i18n|organization-smoke|organization-i18n|organization-settings-form|roles-smoke|roles-i18n|roles-list|roles-create|workflow-definition-smoke|workflow-definition-i18n|workflow-definition-list|workflow-definition-create|advanced-workflow-smoke|advanced-workflow-i18n|advanced-workflow-list|advanced-workflow-create|csv-import-batch|contract-i18n|contract-refresh|asset-smoke|asset-list|asset-create|asset-detail|asset-i18n|asset-search|asset-management-smoke|asset-management-list|asset-management-create|cmdb-smoke|cmdb-list|cmdb-create|cmdb-detail|cmdb-map|cmdb-i18n|it-infrastructure-smoke|it-infrastructure-list|it-infrastructure-detail|software-license-smoke|software-license-list|software-license-detail|contract-management-smoke|contract-management-list|contract-management-drawer|product-setup-smoke|product-setup-list|product-setup-guides|purchase-smoke|purchase-list|purchase-create|purchase-detail|purchase-search|purchase-management-smoke|purchase-management-list|access-scope-smoke|access-scope-list|access-scope-create|access-scope-edit|integration-smoke|integration-list|integration-toggle|integration-detail)\.spec\.js/,
      dependencies: ['auth-setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'e2e/.auth/user.json',
      },
    },

    // ── General Tests: health check, example, etc. ─────────────────────────
    {
      name: 'chromium',
      testMatch: /\/(health-check|example)\.spec\.js/,
      use: { ...devices['Desktop Chrome'] },
    },

    // ── Task Tests: per-task specs written by the improvement-bugfix skill ──
    // (e2e/task/<task-id>.spec.js). Video is always on so the agentic-os QA
    // pipeline can attach a watchable recording to the task — QA confirms
    // from the video before any manual testing.
    // fullyParallel:false → tests run serially; parallel cold navigations
    // saturate the vite dev server and the videos open with 20-30s of white
    // screen waiting for first paint.
    {
      name: 'task',
      testMatch: /e2e\/task\/.*\.spec\.js/,
      dependencies: ['auth-setup'],
      fullyParallel: false,
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'e2e/.auth/user.json',
        video: 'on',
        trace: 'on',
      },
    },
  ],
  // Only start local dev server when no remote E2E_BASE_URL is configured
  ...(isRemote
    ? {}
    : {
        webServer: {
          command: 'npm run dev',
          url: 'http://localhost:3001',
          reuseExistingServer: !process.env.CI,
          timeout: 120 * 1000,
        },
      }),
})
