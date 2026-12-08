/**
 * Network mock for stories.
 *
 * The product's API client (src/api/client.js) is created with axios.create(),
 * which inherits axios.defaults.adapter. Swapping that adapter means every
 * product request is answered here — no backend, no 401 redirects, no toasts.
 *
 * Per story, declare fixtures with `parameters.mockApi` (an array of routes):
 *
 *   parameters: {
 *     mockApi: [
 *       { method: 'get', url: /\/priority\/list/, response: { objectList: PRIORITIES } },
 *       { method: 'post', url: '/request/search', response: (config) => ({ ... }) },
 *       { url: /\/fails/, status: 500, response: { userMessage: 'Server error' } },
 *       { url: /\/slow/, delay: 2000, response: {} },   // show loading states
 *     ],
 *   }
 *
 * `url` is a substring or RegExp matched against the request path. `method`
 * is optional (any). Unmatched requests get DEFAULT_RESPONSE.
 * Shared fixtures for common ITSM lookups live in ./fixtures.js and are
 * active in every story via DEFAULT_ROUTES.
 */
import axios from 'axios'
import { DEFAULT_ROUTES } from './fixtures'

export const DEFAULT_RESPONSE = { objectList: [], totalCount: 0 }

let storyRoutes = []

/** Called by the global loader before each story renders. */
export function setMockRoutes(routes = []) {
  storyRoutes = Array.isArray(routes) ? routes : []
}

/** Every request seen since the story started — handy in `play` assertions. */
export const requestLog = []
if (typeof window !== 'undefined') window.__sbRequestLog = requestLog

const matches = (route, config) => {
  const method = (config.method || 'get').toLowerCase()
  if (route.method && route.method.toLowerCase() !== method) return false
  const url = config.url || ''
  return route.url instanceof RegExp ? route.url.test(url) : url.includes(route.url)
}

async function mockAdapter(config) {
  requestLog.push({ method: config.method, url: config.url, params: config.params, data: config.data })
  const route = [...storyRoutes, ...DEFAULT_ROUTES].find((r) => matches(r, config))
  if (route?.delay) await new Promise((r) => setTimeout(r, route.delay))
  const status = route?.status ?? 200
  const body = route
    ? typeof route.response === 'function'
      ? await route.response(config)
      : route.response
    : DEFAULT_RESPONSE
  const response = {
    data: structuredClone(body ?? {}),
    status,
    statusText: String(status),
    headers: route?.headers || {},
    config,
    request: {},
  }
  if (status >= 400) {
    const err = new Error(`Request failed with status code ${status}`)
    err.response = response
    err.config = config
    err.isAxiosError = true
    throw err
  }
  return response
}

export function installMockApi() {
  axios.defaults.adapter = mockAdapter
}

// Installed on import: the product's client is created with axios.create(),
// which copies the adapter at creation time — so this must run before any
// product module is evaluated (preview.js imports this file first).
installMockApi()
