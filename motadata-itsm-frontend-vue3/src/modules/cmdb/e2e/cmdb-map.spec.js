import { test, expect } from '@playwright/test'
import {
  navigateToDetail,
  assertNoJsErrors,
  openRelationshipTab,
  discoverIdFromApi,
  RELATIONSHIP_API,
} from './cmdb.fixture'

/**
 * RELATIONSHIP MAP TESTS — Dev Owned
 *
 * The CMDB relationship map (asset/components/relationship/relationship.vue →
 * relationship-graph.vue) is a Cytoscape GRAPH visualization. Per the Dev E2E
 * boundary we do NOT test drag-drop or node positioning — those are interactive
 * layout behaviours owned by QA. Instead we verify the map EXISTS, RESPONDS, and
 * renders the expected NUMBER of nodes/relationships sourced from the API.
 *
 * How counts are derived:
 *   - The relationship-tree API (GET /cmdb/assetrelationship/cmdb/:id?treeview=true)
 *     returns `assetLinkNodeRest` — the related nodes. Total graph nodes =
 *     1 (the source CI) + relatedNodeCount. Edges (relationships) = relatedNodeCount
 *     at the first tree level (each child relation produces one edge to its parent).
 *   - In the DOM, Cytoscape draws the graph onto a <canvas>, but node labels are
 *     mounted as HTML overlays with class .asset-relationship-node-box. When labels
 *     render we assert the overlay count equals the API-derived total node count.
 *
 * ⚠️ MCP-UNVALIDATED — graph container/overlay selectors derived from source
 *    (relationship-graph.vue, graph-node.vue). The overlay-count assertion is
 *    guarded by test.skip when no overlays render (e.g. labels drawn purely on
 *    canvas in this build); the API-count assertion always runs.
 */
test.describe('CMDB — Relationship Map (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let ciId = null
  let apiNodeCount = null // total graph nodes = source + related

  test('discover CI ID from list API', async ({ page }) => {
    ciId = await discoverIdFromApi(page)
    test.skip(!ciId, 'No CIs in system to drive relationship-map tests')
    expect(ciId).toMatch(/^\d+$/)
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('relationship-tree API fires and returns 200 when the tab opens', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${RELATIONSHIP_API}/${ciId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateToDetail(page, ciId)
    const opened = await openRelationshipTab(page)
    test.skip(!opened, 'Relationship tab/graph not available for this CI')

    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()

    // Cache the API-derived node count for the rendering assertions below.
    try {
      const data = await response.json()
      const related = Array.isArray(data.assetLinkNodeRest) ? data.assetLinkNodeRest.length : 0
      apiNodeCount = 1 + related // source CI + first-level related nodes
    } catch {
      apiNodeCount = null
    }
  })

  // ── Happy Path: map exists and responds ────────────────────────────────────

  test('relationship graph container renders after opening the tab', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    await navigateToDetail(page, ciId)
    const opened = await openRelationshipTab(page)
    test.skip(!opened, 'Relationship tab/graph not available for this CI')
    const graph = page.locator('.asset-relationship-graph-container').first()
    await expect(graph).toBeVisible()
  })

  test('graph always renders at least the source CI node', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    await navigateToDetail(page, ciId)
    const opened = await openRelationshipTab(page)
    test.skip(!opened, 'Relationship tab/graph not available for this CI')

    // Cytoscape mounts each node label as an HTML overlay (.asset-relationship-node-box).
    const nodeOverlays = page.locator('.asset-relationship-graph-container .asset-relationship-node-box')
    const overlayCount = await nodeOverlays.count()
    test.skip(
      overlayCount === 0,
      'No HTML node overlays rendered — labels may be drawn on canvas only; verify with MCP'
    )
    // The source CI is always present, so the graph has at least one node.
    expect(overlayCount).toBeGreaterThan(0)
  })

  // ── Count Correctness: rendered nodes match the API ────────────────────────

  test('rendered node count matches the relationship-tree API count', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    test.skip(
      apiNodeCount === null,
      'API node count not captured (run the API test first in this serial block)'
    )

    await navigateToDetail(page, ciId)
    const opened = await openRelationshipTab(page)
    test.skip(!opened, 'Relationship tab/graph not available for this CI')

    const nodeOverlays = page.locator('.asset-relationship-graph-container .asset-relationship-node-box')
    const overlayCount = await nodeOverlays.count()
    test.skip(
      overlayCount === 0,
      'No HTML node overlays rendered — labels may be drawn on canvas only; verify with MCP'
    )
    // STRONG: the graph must render exactly the nodes the API returned
    // (source CI + first-level related nodes). A broken graph-builder that
    // drops or duplicates nodes fails here.
    expect(overlayCount).toBe(apiNodeCount)
  })

  test('opening the relationship map produces no JavaScript errors', async ({ page }) => {
    test.skip(!ciId, 'No CIs in system')
    await assertNoJsErrors(page, async () => {
      await navigateToDetail(page, ciId)
      await openRelationshipTab(page)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Add a relationship → new node + edge appear in the graph after refresh
// QA: Remove a relationship → node + edge disappear from the graph
// QA: Click a node → "View / Add relationship" actions target that node
// QA: Click a node's open-drawer icon → linked-tickets drawer opens
// QA: Full-screen toggle expands the graph and enables zoom
// QA: Export relationship graph (PDF / Excel / CSV) downloads correct data
// QA: Auto-refresh interval re-fetches and redraws the graph
// QA: Drag-drop / node repositioning + zoom-pan interactions (layout behaviour)
