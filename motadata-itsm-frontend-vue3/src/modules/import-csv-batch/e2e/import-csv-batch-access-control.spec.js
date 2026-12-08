import { test, expect } from '@playwright/test'
import { navigateTo, CSV_BATCH_URL } from './import-csv-batch.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * CSV Batch module — requires authentication.
 */

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Guest (no storageState) navigates to /csv-batch/request → redirected to /login
// QA: Non-admin user cannot access /csv-batch routes
