// Data source for the admin-hub "Frequently Used Modules" section.
//
// Two calls, both deliberately non-blocking and silent ({ notify: false }):
//   • recordModuleUsageApi   — fire-and-forget beacon sent when a user opens an
//                              admin module. The caller does not await it and we
//                              swallow errors so tracking can never disrupt a
//                              navigation.
//   • getFrequentlyUsedModulesApi — the user's top modules, ranked server-side
//                              by a recency-decayed score.
//
// `moduleKey` is the stable `key` each admin module carries in admin-module-map.js
// — the shared vocabulary between frontend and backend.
import api from '@/api'

/**
 * Record one module open for the current user (fire-and-forget).
 * POST /api/module-usage  body: { moduleKey }
 * @param {string} moduleKey
 * @returns {Promise<void>}
 */
export function recordModuleUsageApi(moduleKey) {
  if (!moduleKey) return Promise.resolve()
  return api
    .post('/module-usage', { moduleKey }, { notify: false })
    .then(() => undefined)
    .catch(() => undefined) // never let usage tracking surface an error
}

/**
 * Fetch the current user's frequently-used modules, ranked.
 * GET /api/module-usage/frequent?limit=N
 * @param {number} [limit=8]
 * @returns {Promise<Array<{ moduleKey: string, hitCount: number, lastSeenAt: number, score: number }>>}
 */
export function getFrequentlyUsedModulesApi(limit = 3) {
  return api
    .get('/module-usage/frequent', { params: { limit }, notify: false })
    .then((rows) => (Array.isArray(rows) ? rows : []))
    .catch(() => [])
}
