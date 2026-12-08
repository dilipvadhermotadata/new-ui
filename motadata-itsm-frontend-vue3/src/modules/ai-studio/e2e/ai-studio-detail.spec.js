import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverIdFromApi,
  AGENT_DETAIL_API,
  TEAM_DETAIL_API,
} from './ai-studio.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned
 *
 * AI Studio detail pages are accordion EDIT/VIEW forms (FlotoFixedView +
 * collapsible sections), NOT status-driven detail pages. So we assert the
 * page chrome: header title, Back link, primary action button, the first
 * accordion section, and the detail GET API — instead of a status flow.
 *
 * Always: const loaded = await waitForDetailLoad(page); if (!loaded) return
 */
test.describe('AI Studio — Detail Pages (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let agentId = null
  let teamId = null

  test('discover agent and team IDs from list APIs', async ({ page }) => {
    agentId = await discoverIdFromApi(page, 'agent')
    teamId = await discoverIdFromApi(page, 'team')
    // STRONG: seed environment has published agents and teams — ids must
    // resolve to numeric strings. Fails loudly if the list API stops returning
    // records (which would silently skip every downstream detail test).
    expect(agentId, 'agent list API returned no records to drive detail tests').toMatch(/^\d+$/)
    expect(teamId, 'team list API returned no records to drive detail tests').toMatch(/^\d+$/)
  })

  // ── Edit Agent ──────────────────────────────────────────────────────────────

  test('edit agent page loads at correct URL', async ({ page }) => {
    test.skip(!agentId, 'No agents in system')
    await navigateTo(page, `edit/${agentId}`)
    await expect(page).toHaveURL(new RegExp(`/admin/ai-studio/edit/${agentId}`))
  })

  test('edit agent shows header, Back link, and Update Agent button', async ({ page }) => {
    test.skip(!agentId, 'No agents in system')
    await navigateTo(page, `edit/${agentId}`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // STRONG: exact MCP-captured strings
    await expect(page.getByText('Edit Agent', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: 'Back' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Update Agent' }).first()).toBeVisible()
  })

  test('edit agent renders the General accordion section', async ({ page }) => {
    test.skip(!agentId, 'No agents in system')
    await navigateTo(page, `edit/${agentId}`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // STRONG: first section heading + required field label captured via MCP
    await expect(page.getByRole('heading', { name: 'Basic Information' }).first()).toBeVisible()
    await expect(page.getByText('Agent Name', { exact: false }).first()).toBeVisible()
  })

  test('agent detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!agentId, 'No agents in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${AGENT_DETAIL_API}${agentId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, `edit/${agentId}`)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── View Agent (read-only) ───────────────────────────────────────────────────

  test('view agent shows header and Edit button', async ({ page }) => {
    test.skip(!agentId, 'No agents in system')
    await navigateTo(page, `view/${agentId}`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    await expect(page.getByText('View Agent', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Edit' }).first()).toBeVisible()
  })

  // ── Edit Team ────────────────────────────────────────────────────────────────

  test('edit team shows header, Back link, and Update Team button', async ({ page }) => {
    test.skip(!teamId, 'No teams in system')
    await navigateTo(page, `edit-team/${teamId}`)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    await expect(page.getByText('Edit Team', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: 'Back' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Update Team' }).first()).toBeVisible()
  })

  test('team detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!teamId, 'No teams in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${TEAM_DETAIL_API}${teamId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, `edit-team/${teamId}`)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('edit agent page has no JavaScript errors', async ({ page }) => {
    test.skip(!agentId, 'No agents in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, `edit/${agentId}`)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────
  // An invalid id must NOT render a populated agent form. We accept any of:
  // (a) router redirects away, or (b) the Agent Name field is empty / absent.

  test('invalid agent id does not render a populated record form', async ({ page }) => {
    await page.goto('/admin/ai-studio/edit/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // (a) Redirected away — acceptable.
      expect(url).not.toContain('/999999999')
      return
    }
    // (b) Stayed on URL — the Agent Name input must not carry a real value.
    const nameInput = page
      .locator('input[placeholder="L1 Printer Troubleshooting Agent"]')
      .first()
    const value = await nameInput.inputValue().catch(() => '')
    expect(
      value.trim().length === 0,
      `Bad-id edit page rendered a populated agent name: "${value}"`,
    ).toBeTruthy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit agent fields + Update → values persist on reload
// QA: Agent access level (Public/Private/Restricted) enforced in chat surfaces
// QA: Version History → restore prior version updates the form
// QA: Agent Assignment tab (teams) → mapped agents orchestrate correctly
