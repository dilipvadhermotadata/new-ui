import { test, expect } from '@playwright/test'
import { navigateTo, WORKFLOW_DEFINITION_CREATE_URL } from './workflow-definition.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/workflow-definition → redirected to /login
// QA: Non-admin technician cannot access /admin/workflow-definition routes
