import { test, expect } from '@playwright/test'
import { navigateTo, OS_DEPLOYMENT_CREATE_URL, OS_DEPLOYMENT_IMAGES_URL } from './os-deployment.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Admin module — all routes require authentication.
 */

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Guest (no storageState) navigates to /admin/os-deployment/deployment → redirected to /login
// QA: Non-admin technician cannot access /admin/os-deployment routes
