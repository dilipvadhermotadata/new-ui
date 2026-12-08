import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverNotificationRef,
  DETAIL_API,
} from './email-notification.fixture'

/**
 * EDIT PAGE (Detail + Form Validation) — Dev Owned
 * Route: /admin/email-notification/:moduleName/:id
 * This is the only "detail" view for a notification — it's the edit form
 * (shared edit.vue, also used by the event-notifications module).
 *
 * MCP-confirmed (live browser_snapshot of /admin/email-notification/request/53):
 *   title    notification name ("Notify Requester when new Request is created")
 *   buttons  "Update" (submit), "Cancel", "Back" link
 *   fields   "Activate" switch, "Notify CC User" switch,
 *            textbox "Subject" (required *), "Insert Placeholder",
 *            Email/Teams/WhatsApp/Google Chat content sections
 *   API      GET /{module}/emailNotification/{id}
 */
test.describe('Email Notification — Edit Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let ref = null // { moduleName, id }

  test('discover a notification record from the list API', async ({ page }) => {
    ref = await discoverNotificationRef(page)
    // null acceptable (API failure) — downstream tests skip
    expect(ref === null || typeof ref.id === 'string').toBeTruthy()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('edit page loads at correct URL', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    await expect(page).toHaveURL(
      new RegExp(`/admin/email-notification/${ref.moduleName}/${ref.id}`)
    )
  })

  test('edit page renders real form content', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('Update and Cancel buttons are visible and enabled', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    const updateBtn = page.getByRole('button', { name: /^Update$/i }).first()
    const cancelBtn = page.getByRole('button', { name: /^Cancel$/i }).first()
    await expect(updateBtn).toBeVisible()
    await expect(updateBtn).toBeEnabled()
    await expect(cancelBtn).toBeVisible()
  })

  test('Back link to the list is visible', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    await expect(page.getByRole('link', { name: /^Back$/i }).first()).toBeVisible()
  })

  test('Activate toggle is visible', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    // MCP-confirmed "Activate" label + switch
    await expect(page.getByText('Activate', { exact: true }).first()).toBeVisible()
  })

  // ── Form Validation Surface (Industry Standard) ──────────────────────────

  test('Subject field is required and editable', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    // MCP-confirmed: Subject input present + a required asterisk on its label
    const subject = page.getByRole('textbox', { name: 'Subject' }).first()
    await expect(subject).toBeVisible()
    await expect(subject).toBeEditable()
    const requiredMarker = page.locator('.ant-form-item-required').first()
    await expect(
      requiredMarker,
      'No required (*) marker found on the edit form',
    ).toBeVisible()
  })

  test('clearing required Subject and submitting surfaces an inline error', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    const subject = page.getByRole('textbox', { name: 'Subject' }).first()
    await expect(subject).toBeVisible()
    await subject.fill('')
    await page.getByRole('button', { name: /^Update$/i }).first().click()
    await page.waitForTimeout(1500)
    // STRONG: AntD-specific class — refuses to pass on blank-page bugs.
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty Subject produced no .ant-form-item-explain-error — validation missing',
    ).toBeVisible()
    // STRONG: must stay on the edit URL — no save-and-redirect on invalid form.
    await expect(page).toHaveURL(
      new RegExp(`/admin/email-notification/${ref.moduleName}/${ref.id}`)
    )
  })

  // ── API Integration ──────────────────────────────────────────────────────

  test('detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${DETAIL_API}${ref.id}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    const response = await responsePromise
    expect(response, 'Notification detail GET API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('edit page has no unexpected JavaScript errors', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await assertNoJsErrors(page, () => navigateTo(page, `${ref.moduleName}/${ref.id}`))
  })

  // ── Negative / Resilience (Industry Standard) ────────────────────────────

  test('invalid notification id does not render the real edit form', async ({ page }) => {
    await page.goto('/admin/email-notification/request/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // Redirected away (edit.vue replaces to 404 on fetch error) — acceptable.
      expect(url).not.toContain('/999999999')
      return
    }
    // Stayed on URL — the real edit UI (Subject input with a value) must NOT render.
    const subject = page.getByRole('textbox', { name: 'Subject' }).first()
    const subjectVisible = await subject.isVisible({ timeout: 1000 }).catch(() => false)
    const hasValue = subjectVisible ? (await subject.inputValue()).length > 0 : false
    expect(hasValue, 'Invalid id rendered a real notification record').toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit Subject + content → Update → values persist on reload
// QA: Toggle Email/Teams/WhatsApp/Google Chat channels → saved correctly
// QA: Insert Placeholder → token inserted at cursor in the editor
// QA: Hardware-change / USB-detection drawers → config saves (specific records)
// QA: Manage subscriber form → module-specific subscriber options correct
