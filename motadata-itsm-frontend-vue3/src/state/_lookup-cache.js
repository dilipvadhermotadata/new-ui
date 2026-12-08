const DEFAULT_PAGE_SIZE = 100
// Rows mount across several frames (virtual scroller, per-row async values), so
// a same-tick window would collect only one frame's worth of missing ids.
const BATCH_WINDOW = 50

/**
 * Pinia options for an id-keyed cache over a paged, server-side search — the
 * shape a picker needs when its table is too large to ship to the client.
 * Spread into `defineStore`. `fetch(filter, limit, offset, params, scope)` must
 * resolve `{ items }`; `scope` partitions the page and batch for entities whose
 * list differs per module (asset groups) or per param set (computer groups).
 *
 * Records are kept until `invalidate()`, so anything a response carried once
 * resolves free afterwards. Callers must invalidate on a mutation.
 *
 * Two invariants callers depend on:
 * - An open id batch keeps the `params` of whoever opened it, so anything that
 *   changes the result set must be folded into `scope`, not passed as `params`.
 * - Each store imports its api module, which imports the store's helpers back to
 *   invalidate. That cycle only resolves because both sides are hoisted
 *   `export function` declarations used lazily — don't convert either to a const.
 */
export function lookupCacheStore(
  fetch,
  { pageSize = DEFAULT_PAGE_SIZE, pageFilter = {}, resolveParams = { archived: true } } = {}
) {
  // Promises aren't state; they live at module level like `_lastLoggedIn` in
  // the sibling stores.
  const pagePromises = new Map()
  const batches = new Map()
  // Bumped by invalidate(); a response from an earlier era is dropped rather
  // than written back into the cache that was just cleared.
  let generation = 0

  return {
    state: () => ({
      records: {},
      pageIds: {},
    }),
    actions: {
      _merge(items) {
        items.forEach((item) => {
          this.records[item.id] = item
        })
        return items
      },
      pageOptions(scope = '') {
        return (this.pageIds[scope] || []).map((id) => this.records[id]).filter(Boolean)
      },
      // Single-flight: every picker on screen — and the dropdown's trailing
      // throttled call — awaits the same request. A revisit costs nothing.
      loadPage(scope = '', params = {}) {
        if (!pagePromises.has(scope)) {
          const era = generation
          const promise = fetch(pageFilter, pageSize, 0, params, scope)
            .then(({ items }) => {
              if (era !== generation) return
              this.pageIds[scope] = this._merge(items).map((item) => item.id)
            })
            .catch((error) => {
              // a failed page must not be served to the next caller — but only evict
              // our own entry, never the retry invalidate() already queued behind us
              if (era === generation) pagePromises.delete(scope)
              throw error
            })
          pagePromises.set(scope, promise)
        }
        return pagePromises.get(scope).then(() => this.pageOptions(scope))
      },
      // Free when the rows are already here; one `id in (...)` — shared by all
      // concurrent callers — for archived rows or ids beyond the first page.
      async resolveIds(ids, scope = '', params = {}) {
        const missing = ids.filter((id) => !(id in this.records))
        if (missing.length) {
          let batch = batches.get(scope)
          // A batch stays open until its response lands, so a row arriving
          // mid-flight waits on it. Ids it never sent need a batch of their own.
          if (batch && batch.sent && missing.some((id) => !batch.ids.has(id))) {
            batch = undefined
          }
          if (!batch) {
            const era = generation
            const open = { ids: new Set(), sent: false }
            open.promise = new Promise((resolve) => setTimeout(resolve, BATCH_WINDOW)).then(() => {
              open.sent = true
              const collected = [...open.ids]
              return fetch(
                { ids: collected },
                collected.length,
                0,
                { ...resolveParams, ...params },
                scope
              ).then(({ items }) => {
                if (era !== generation) return
                this._merge(items)
                // Remember the misses too, or a hard-deleted row is re-requested
                // on every dropdown open.
                collected.forEach((id) => {
                  if (!(id in this.records)) this.records[id] = null
                })
              })
            })
            open.promise
              .catch(() => {})
              .then(() => batches.get(scope) === open && batches.delete(scope))
            batches.set(scope, open)
            batch = open
          }
          missing.forEach((id) => batch.ids.add(id))
          await batch.promise
        }
        return ids.map((id) => this.records[id]).filter(Boolean)
      },
      search(filter, limit = DEFAULT_PAGE_SIZE, scope = '', params = {}) {
        return fetch(filter, limit, 0, params, scope).then((data) => {
          this._merge(data.items)
          return data
        })
      },
      // Picker open: refetch the page, keep the rows. Unlike invalidate() this can't
      // blank a label another picker is mid-resolve on; by-id rows outside the
      // first page stay as cached until a mutation.
      refresh() {
        pagePromises.clear()
      },
      invalidate() {
        generation += 1
        this.records = {}
        this.pageIds = {}
        pagePromises.clear()
        batches.clear()
      },
      // Logout dispatches `destroy` to every store. $reset() is not enough here:
      // it clears state but leaves the settled pagePromises behind, so loadPage()
      // would resolve the stale promise against an empty pageIds forever.
      destroy() {
        this.invalidate()
      },
    },
  }
}
