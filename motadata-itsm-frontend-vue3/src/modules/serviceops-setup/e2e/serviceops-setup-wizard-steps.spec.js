import { test, expect } from '@playwright/test'
import {
  openWizard,
  waitForWizard,
  COMPLETED_WIZARD_STATE,
  TECHNICIAN_STEP_STATE,
  assertNoJsErrors,
} from './serviceops-setup.fixture'

/**
 * WIZARD STEPS TESTS — Dev Owned
 *
 * serviceops-setup is a 5-step MSteps wizard (Welcome → Branding → Email Setup →
 * Technician Invite → Final Review). Dev verifies the structural + navigation
 * contract: the stepper renders 5 steps, step 1 is active on load, Next advances
 * to the next step, Back returns, and the terminal step exposes the "Launch
 * ServiceOps" finish button. Step-by-step business correctness is QA.
 *
 * All selectors and content were captured live via Playwright MCP.
 * Forward navigation past step 1 is driven by the real "Next" button (the step
 * rail does not allow jumping to not-yet-reached steps).
 */
test.describe('ServiceOps Setup — Wizard Steps (Authenticated)', () => {
  test('wizard loads at the correct URL', async ({ page }) => {
    await openWizard(page)
    await expect(page).toHaveURL(/\/serviceops-setup/)
  })

  test('stepper renders all 5 steps with the expected labels', async ({ page }) => {
    await openWizard(page)
    const steps = page.locator('.ant-steps-item')
    await expect(steps).toHaveCount(5)
    // STRONG: pin each label in order — captured from MCP.
    const titles = page.locator('.ant-steps-item-title')
    await expect(titles.nth(0)).toHaveText('Welcome')
    await expect(titles.nth(1)).toHaveText('Branding')
    await expect(titles.nth(2)).toHaveText('Email Setup')
    await expect(titles.nth(3)).toHaveText('Technician Invite')
    await expect(titles.nth(4)).toHaveText('Final Review')
  })

  test('step 1 (Welcome) is active on initial load', async ({ page }) => {
    await openWizard(page)
    // STRONG: AntD active/process class on the first step...
    const step1 = page.locator('.ant-steps-item').nth(0)
    await expect(step1).toHaveClass(/ant-steps-item-(active|process)/)
    // ...and the Welcome content + 1/5 progress confirm it.
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome to ServiceOps' })).toBeVisible()
    await expect(page.getByText('1/5')).toBeVisible()
  })

  test('Next and Start Wizard buttons are visible on step 1', async ({ page }) => {
    await openWizard(page)
    await expect(page.getByRole('button', { name: 'Start Wizard' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Next$/ }).first()).toBeVisible()
    // STRONG: no Back button on the first step.
    await expect(page.getByRole('button', { name: /^Back$/ })).toHaveCount(0)
  })

  test('clicking Next advances from Welcome to Branding', async ({ page }) => {
    await openWizard(page)
    await page.getByRole('button', { name: /^Next$/ }).first().click()
    await page.waitForTimeout(1500)
    // STRONG: step-2 content + progress prove the advance.
    await expect(page.getByRole('heading', { level: 1, name: 'Branding' })).toBeVisible()
    await expect(page.getByText('2/5')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Back$/ }).first()).toBeVisible()
  })

  test('clicking Back returns from Branding to Welcome', async ({ page }) => {
    await openWizard(page)
    await page.getByRole('button', { name: /^Next$/ }).first().click()
    await page.waitForTimeout(1500)
    await expect(page.getByRole('heading', { level: 1, name: 'Branding' })).toBeVisible()
    await page.getByRole('button', { name: /^Back$/ }).first().click()
    await page.waitForTimeout(1200)
    // STRONG: back on step 1.
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome to ServiceOps' })).toBeVisible()
    await expect(page.getByText('1/5')).toBeVisible()
  })

  test('final step exposes the "Launch ServiceOps" finish button', async ({ page }) => {
    // Open with every step done → wizard lands on the Final Review step.
    await openWizard(page, COMPLETED_WIZARD_STATE)
    await expect(page.getByRole('heading', { level: 1, name: 'Final Review' })).toBeVisible()
    // STRONG: terminal action replaces Next on the last step.
    await expect(page.getByRole('button', { name: 'Launch ServiceOps' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Next$/ })).toHaveCount(0)
  })

  test('wizard has no JavaScript errors while navigating', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await openWizard(page)
      await page.getByRole('button', { name: /^Next$/ }).first().click()
      await waitForWizard(page)
    })
  })
})

// ─── Form Validation Surface — Industry Standard ─────────────────────────────
// The Technician Invite step (step 4) hosts a real FlotoForm with three required
// FlotoFormItems (Name, Email, Roles) and a "Send Invites" submit. We open the
// wizard directly on that step via TECHNICIAN_STEP_STATE, which marks Email as
// `completed` so `isEmailSetupCompleted` is true — that is the ONLY state where
// the submit is enabled and the invite form is reachable. These tests pin the
// validation contract: required markers render and a bad submit surfaces an
// inline `.ant-form-item-explain-error`. They cost a few lines and catch an
// entire class of silently-broken-validation regressions.
test.describe('ServiceOps Setup — Form Validation Surface (Technician Invite)', () => {
  test('invite form renders with the Name, Email and Roles fields', async ({ page }) => {
    await openWizard(page, TECHNICIAN_STEP_STATE)
    // STRONG: we are on the Technician Invite step, not some other step.
    await expect(page.getByRole('heading', { level: 1, name: 'Technician Invite' })).toBeVisible()
    // STRONG: the three labelled form items are present.
    const form = page.locator('.ant-form').first()
    await expect(form).toBeVisible()
    for (const label of ['Name', 'Email', 'Roles']) {
      await expect(
        form.locator('.ant-form-item-label label', { hasText: new RegExp(`^${label}$`) }).first()
      ).toBeVisible()
    }
  })

  test('Name, Email and Roles labels render the required asterisk marker', async ({ page }) => {
    await openWizard(page, TECHNICIAN_STEP_STATE)
    await expect(page.getByRole('heading', { level: 1, name: 'Technician Invite' })).toBeVisible()
    const form = page.locator('.ant-form').first()
    for (const label of ['Name', 'Email', 'Roles']) {
      const labelEl = form
        .locator('.ant-form-item-label label', { hasText: new RegExp(`^${label}$`) })
        .first()
      await expect(labelEl).toBeVisible()
      // AntD marks a required FlotoFormItem with `.ant-form-item-required` on the
      // label (which renders the red `*`). Either the class or a literal `*` proves it.
      const labelHtml = await labelEl.evaluate((el) => el.outerHTML).catch(() => '')
      const labelText = (await labelEl.textContent()) || ''
      const hasMarker =
        labelText.includes('*') || labelHtml.includes('ant-form-item-required')
      expect(
        hasMarker,
        `"${label}" label is missing a required marker — validation rules not wired: ${labelHtml}`
      ).toBeTruthy()
    }
  })

  test('submitting the empty invite form surfaces an inline validation error', async ({ page }) => {
    await openWizard(page, TECHNICIAN_STEP_STATE)
    await expect(page.getByRole('heading', { level: 1, name: 'Technician Invite' })).toBeVisible()
    // Submit must be enabled here (email completed) — click it with all fields empty.
    const sendBtn = page.getByRole('button', { name: 'Send Invites' })
    await expect(sendBtn).toBeEnabled()
    await sendBtn.click()
    await page.waitForTimeout(1200)
    // STRONG: at least one AntD field-explain error must be visible after a bad submit.
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — invite form validation is missing'
    ).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Email Setup step — full EmailConfigForm validation (required server/port/auth)
//     once an empty-config state is reachable (no existing outgoing config)
// QA: Complete each step with valid data → final "Launch ServiceOps" succeeds
// QA: Back button retains data entered on the previous step
// QA: Email Setup step — configure + test connection → step marked completed
// QA: Technician Invite step — send invite → invitation email dispatched
// QA: Skip on a skippable step records 'skipped' and advances correctly
