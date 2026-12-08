import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverNotificationRef,
  EMAIL_DETAIL_API,
} from './event-notifications.fixture'

/**
 * APP-NOTIFICATION EDIT PAGE (Detail + Form Validation) — Dev Owned
 * Route: /admin/event-notifications/:moduleName/:id  (shared email edit.vue)
 *
 * MCP-confirmed (live browser_snapshot of /admin/event-notifications/request/53):
 *   title    notification name
 *   buttons  "Update" (submit), "Cancel", "Back" link
 *   fields   "Activate" switch, textbox "Subject" (required *),
 *            Email/Teams/WhatsApp/Google Chat content sections
 *   API      GET /{module}/emailNotification/{id}
 */
test.describe('Event Notifications — App Notification Edit (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let ref = null // { moduleName, id }

  test('discover an app-notification record from the list API', async ({ page }) => {
    ref = await discoverNotificationRef(page)
    expect(ref === null || typeof ref.id === 'string').toBeTruthy()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('edit page loads at correct URL', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    await expect(page).toHaveURL(
      new RegExp(`/admin/event-notifications/${ref.moduleName}/${ref.id}`)
    )
  })

  test('edit page renders real form content', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('Update, Cancel and Back controls are present', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    const updateBtn = page.getByRole('button', { name: /^Update$/i }).first()
    await expect(updateBtn).toBeVisible()
    await expect(updateBtn).toBeEnabled()
    await expect(page.getByRole('button', { name: /^Cancel$/i }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /^Back$/i }).first()).toBeVisible()
  })

  test('Activate toggle is visible', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    await expect(page.getByText('Activate', { exact: true }).first()).toBeVisible()
  })

  // ── Form Validation Surface ───────────────────────────────────────────────

  test('Subject field is required and editable', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    const subject = page.getByRole('textbox', { name: 'Subject' }).first()
    await expect(subject).toBeVisible()
    await expect(subject).toBeEditable()
    await expect(
      page.locator('.ant-form-item-required').first(),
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
    await expect(
      page.locator('.ant-form-item-explain-error').first(),
      'Empty Subject produced no .ant-form-item-explain-error — validation missing',
    ).toBeVisible()
    await expect(page).toHaveURL(
      new RegExp(`/admin/event-notifications/${ref.moduleName}/${ref.id}`)
    )
  })

  // ── API Integration ──────────────────────────────────────────────────────

  test('detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${EMAIL_DETAIL_API}${ref.id}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    const response = await responsePromise
    expect(response, 'Notification detail GET API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Negative / Resilience ──────────────────────────────────────────────────

  test('invalid notification id does not render the real edit form', async ({ page }) => {
    await page.goto('/admin/event-notifications/request/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // edit.vue replaces to 404 on fetch error — acceptable.
      expect(url).not.toContain('/999999999')
      return
    }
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
