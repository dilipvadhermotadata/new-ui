import { nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { transformSearchCriteriasForServer } from '@data/search'
import { usePageStore } from '@state/page/pageStore'

// pageStore key -> the list it belongs to, and the page it last redirected to.
const persistedPages = new Map()
const routersWithCleanup = new WeakSet()

const isUnder = (path, base) => path === base || path.startsWith(`${base}/`)

function keepsSearch(page, to) {
  if (isUnder(to.path, page.listPath)) return true
  const target = page.target
  if (!target) return false
  // A record in another module keeps that module (record-to-record hops); one in the list's
  // own module keeps only that page, so a search does not follow the user around the module.
  if (target.module) return to.meta?.moduleName === target.module
  return to.name === target.name || isUnder(to.path, target.path)
}

function installCleanup(router, pageStore) {
  if (routersWithCleanup.has(router)) return
  routersWithCleanup.add(router)
  router.afterEach((to, from) => {
    persistedPages.forEach((page, key) => {
      if (from.name === page.listRoute) {
        const toModule = to.meta?.moduleName
        page.target = isUnder(to.path, page.listPath)
          ? null
          : { module: toModule !== page.listModule ? toModule : null, name: to.name, path: to.path }
      }
      if (keepsSearch(page, to)) return
      persistedPages.delete(key)
      // After the render, so the page being left does not refetch with emptied criteria.
      nextTick(() => pageStore.destroy(key))
    })
  })
}

/**
 * Keeps a FlotoSearchBar's search when its page redirects (row click, link) and the user comes
 * back. It lives while the user stays on the list's pages (its path and below) or on the page it
 * redirected to, and is cleared anywhere else. Use with `:persist-criteria="true"`:
 *
 *   const searchCriterias = ref(usePersistedSearch(moduleName)) // what @change stores
 *
 * A page that reads its search from the page store (one with a FlotoSearchSelector) ignores the
 * result and calls it only for the lifetime and `savedSearches`.
 *
 * - `key`: when the bar's module entry is used by another page, pass a unique key here and the
 *   same value as the bar's `persist-key` (e.g. per record for a tab inside a detail page).
 * - `savedSearches`: for a FlotoSearchSelector; loads them once, since a reload resets the bar.
 *
 * @returns The restored search in the shape the bar's `@change` emits; empty, as the bar emits
 *   when cleared, if none is kept.
 */
export function usePersistedSearch(moduleName, { key = moduleName, savedSearches = false } = {}) {
  const pageStore = usePageStore()
  const route = useRoute()
  persistedPages.set(key, {
    listRoute: route.name,
    listPath: route.path,
    listModule: route.meta?.moduleName,
    target: null,
  })
  installCleanup(useRouter(), pageStore)
  if (savedSearches) pageStore.fetchOnce(key)

  return transformSearchCriteriasForServer(
    moduleName,
    pageStore.getPageProperty(key, 'searchCriterias')
  )
}
