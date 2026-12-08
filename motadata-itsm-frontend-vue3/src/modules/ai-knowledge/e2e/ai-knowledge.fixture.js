import { test as base, expect } from '@playwright/test'

/**
 * Shared fixtures for the AI Knowledge module E2E tests.
 *
 * The `ai-knowledge` module is a thin route shim — its view components live in
 * `src/modules/ai-management/views/knowledge/`. Routes are mounted under the
 * Admin module, so every URL is prefixed with `/admin`.
 *
 * Shape: Tree / Explorer (folders → collections → collection elements).
 *
 * Route map (all under /admin):
 *   /admin/knowledge                          → Knowledge Collections — folder grid (list)
 *   /admin/knowledge/:id                      → Folder detail — collections grid
 *   /admin/knowledge/:folderId/collection/:id → Collection element — articles/files/websites + Test panel
 *
 * (Create is drawer-based — "Create Folder" / "Create Collection" open drawers;
 *  there are no dedicated create routes.)
 *
 * Page-load APIs (captured via MCP):
 *   Folder list:      POST /api/ai_studio/ai_knowledge_set_folder/search/byqual
 *   Folder detail:    GET  /api/ai_studio/ai_knowledge_set_folder/:id
 *   Collection list:  POST /api/ai_studio/ai_knowledgeset/search/byqual
 *   Collection detail:GET  /api/ai_studio/ai_knowledgeset/:id
 *   Element list:     POST /api/ai_studio/ai_knowledge/search/byqual
 */
export const test = base.extend({
  knowledgePage: async ({ page }, use) => {
    await page.goto('/admin/knowledge')
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },
})

export { expect }

/** Base URL for the folder list / explorer routes */
export const MODULE_URL = '/admin/knowledge'

/** Page-load / detail API fragments (matched against request URLs) */
export const FOLDER_LIST_API = 'ai_studio/ai_knowledge_set_folder/search/byqual'
export const FOLDER_DETAIL_API = 'ai_studio/ai_knowledge_set_folder/'
export const COLLECTION_LIST_API = 'ai_studio/ai_knowledgeset/search/byqual'
export const COLLECTION_DETAIL_API = 'ai_studio/ai_knowledgeset/'
export const ELEMENT_LIST_API = 'ai_studio/ai_knowledge/search/byqual'

/** Exact MCP-captured content used in toContainText / role assertions */
export const PAGE_HEADER = 'Knowledge Collections'
export const SEARCH_PLACEHOLDER = 'Select field to search...'
export const CREATE_FOLDER_LABEL = 'Create Folder'
export const CREATE_COLLECTION_LABEL = 'Create Collection'
export const ALL_FOLDERS_LABEL = 'All Folders'

/**
 * Known errors that are expected and can be safely ignored.
 * Copied from the shared ticket / ai-studio fixtures — same dev-server noise.
 */
export const KNOWN_ERRORS = [
  'Permission Denied', 'AxiosError', 'Request failed', 'Network Error',
  'Failed to load resource', 'ChatSocketProvider', 'xhr poll error',
  '<svg> attribute', '502', '401', '403', '404',
  'ant-design-vue', 'is deprecated',
  'InvalidStateError',
  'SockJS',
  'Clear-Site-Data',
  'Content-Security-Policy',
  'Unhandled error',
  'is not a function',
  'Failed to fetch',
  'WebSocket connection to',
  'handshake-token',
  'Could not find one or more icon', // dev-only FontAwesome icon-set warnings
]

/**
 * Assert that a page action produces no unexpected JavaScript errors.
 */
export async function assertNoJsErrors(page, fn) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await fn()
  const unexpected = errors.filter(
    (msg) => !KNOWN_ERRORS.some((known) => msg.includes(known))
  )
  expect(unexpected).toEqual([])
}

/**
 * Navigate to an absolute app URL and wait for #app to have real content.
 * Pass a full path (e.g. '/admin/knowledge/7' or '/admin/knowledge/7/collection/11').
 */
export async function navigateToUrl(page, url) {
  await page.goto(url)
  await page.waitForLoadState('domcontentloaded')
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(2000)
}

/**
 * Navigate to an AI Knowledge route and wait for #app content.
 * @param {import('@playwright/test').Page} page
 * @param {string} [subPath] - e.g. '7', '7/collection/11', or '' for the folder list
 */
export async function navigateTo(page, subPath) {
  const url = subPath ? `${MODULE_URL}/${subPath}` : MODULE_URL
  await navigateToUrl(page, url)
}

/**
 * Discover the first record id from a list search API (POST byqual).
 * @param {import('@playwright/test').Page} page
 * @param {string} listUrl   - page URL that triggers the search
 * @param {string} apiPath   - API fragment to wait on
 * @returns {Promise<string|null>}
 */
export async function discoverIdFromApi(page, listUrl, apiPath) {
  const responsePromise = page.waitForResponse(
    (resp) =>
      resp.url().includes(apiPath) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateToUrl(page, listUrl)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      const list = data.objectList || data.items || data.list || []
      if (list.length > 0 && list[0].id !== undefined) return String(list[0].id)
    } catch { /* JSON parse failed */ }
  }
  return null
}

/**
 * Discover the full folder list from the folder-list API (POST byqual).
 * @returns {Promise<Array<object>>}
 */
export async function discoverFolderList(page) {
  const responsePromise = page.waitForResponse(
    (resp) =>
      resp.url().includes(FOLDER_LIST_API) && resp.request().method() === 'POST',
    { timeout: 20000 }
  ).catch(() => null)

  await navigateToUrl(page, MODULE_URL)
  const response = await responsePromise

  if (response && response.ok()) {
    try {
      const data = await response.json()
      return data.objectList || data.items || data.list || []
    } catch { /* JSON parse failed */ }
  }
  return []
}

/**
 * Discover a real folder id that HAS collections, then a collection id inside
 * it. Folders carry an `aiKnowledgeSetCount` — we prefer a non-empty folder so
 * the collection-element tests have data to drill into. Falls back to the first
 * folder if none report collections. Returns { folderId, collectionId } —
 * either may be null when the seed env is empty.
 */
export async function discoverFolderAndCollection(page) {
  const folders = await discoverFolderList(page)
  if (!folders.length) return { folderId: null, collectionId: null }

  const withCollections =
    folders.find((f) => (f.aiKnowledgeSetCount || 0) > 0) || folders[0]
  const folderId = String(withCollections.id)

  const collectionId = await discoverIdFromApi(
    page,
    `${MODULE_URL}/${folderId}`,
    COLLECTION_LIST_API
  )
  return { folderId, collectionId }
}
