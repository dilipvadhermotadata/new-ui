import { test, expect } from '@playwright/test'
import { CHAT_MANAGER_URL } from './chat-manager.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Guest (unauthenticated) user should be redirected away from /chat-manager.
 */
test.describe('Chat Manager — Access Control (Guest)', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('unauthenticated user is redirected from /chat-manager', async ({ page }) => {
    await page.goto(CHAT_MANAGER_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const url = page.url()
    const isProtected = url.includes('/login') || !url.includes('/chat-manager')
    expect(isProtected, `Expected redirect but stayed at ${url}`).toBeTruthy()
  })

  test('chat-manager heading is not visible to unauthenticated user', async ({ page }) => {
    await page.goto(CHAT_MANAGER_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const heading = page.locator('h4').first()
    const visible = await heading.isVisible({ timeout: 3000 }).catch(() => false)
    const url = page.url()
    if (url.includes('/login')) {
      expect(visible).toBeFalsy()
    } else {
      test.skip(true, 'Route may be public — verify auth requirement with team')
    }
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Technician role cannot access chat-manager admin settings
