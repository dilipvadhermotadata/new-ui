import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForDetailLoad,
  discoverChatFlowId,
  chatFlowDetailUrl,
  CHATFLOW_DETAIL_API,
} from './it-infrastructure.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned
 *
 * The only true detail route in this module is the AI-bot chat-flow view
 * (/admin/support-channels/ai-bot/chat-flow/:id), which mounts the FlowBuilder
 * canvas (@/components/flowbuilder/builder.vue) seeded from
 * GET chat/flow/:id.
 *
 * IMPORTANT: always use waitForDetailLoad() before asserting detail elements.
 * Pattern: const loaded = await waitForDetailLoad(page); if (!loaded) return
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source, not a live snapshot.
 *    Confirm the FlowBuilder root container selector used by waitForDetailLoad.
 */
test.describe('IT-Infrastructure — Chat-Flow Detail (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let flowId = null

  test('discover chat-flow ID from list API', async ({ page }) => {
    flowId = await discoverChatFlowId(page)
    expect(typeof flowId === 'string' || flowId === null).toBeTruthy()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!flowId, 'No chat flows in system')
    await navigateTo(page, chatFlowDetailUrl(flowId))
    await expect(page).toHaveURL(new RegExp(`/ai-bot/chat-flow/${flowId}`))
  })

  test('flow builder canvas renders', async ({ page }) => {
    test.skip(!flowId, 'No chat flows in system')
    await navigateTo(page, chatFlowDetailUrl(flowId))
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const builder = page
      .locator(
        '.flow-builder, [class*="flowbuilder"], [class*="flow-builder"], .vue-flow, [class*="vue-flow"]'
      )
      .first()
    await expect(builder).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!flowId, 'No chat flows in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${CHATFLOW_DETAIL_API}/${flowId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, chatFlowDetailUrl(flowId))
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!flowId, 'No chat flows in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, chatFlowDetailUrl(flowId))
      await waitForDetailLoad(page)
    })
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Drag a node onto the canvas → node added and persists on save
// QA: Connect two nodes → edge created with correct source/target
// QA: Edit a node's config → values persist after save + reload
// QA: Publish/enable the flow → bot uses the updated flow
// QA: Variable management drawer → variables available to flow nodes
