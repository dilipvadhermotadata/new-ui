import { test as base, expect } from '@playwright/test'

/**
 * Fixtures for Form Rule EXECUTION tests — rules that actually fire on a module
 * form, as opposed to the admin CRUD surface covered by form-rules.fixture.js.
 *
 * Rules are seeded over the REST API rather than through the rule builder. The
 * builder is five nested dropdown components deep; driving it for every case
 * would couple execution assertions to editor selectors and triple the runtime.
 * A small set of builder-driven tests still exists to prove the editor writes a
 * payload the engine honors — see execution-lum.spec.js.
 *
 * Auth: the bearer lives AES-encrypted in localStorage under an encrypted key
 * name (see src/api/client.js), so it cannot be read from storageState. Instead
 * we capture the Authorization header off the app's own first API call, which
 * needs no crypto and survives any change to the storage format.
 */
export const test = base
export { expect }

export const API = '/api'
export const ADMIN_URL = '/admin/form-rules'

/** Modules whose form-rule editor offers Set Value > From (LUM_001 scope). */
export const LOGGED_IN_USER_MODULES = ['request', 'problem', 'change']

export const KNOWN_ERRORS = [
  'Permission Denied',
  'AxiosError',
  'Request failed',
  'Network Error',
  'Failed to load resource',
  'ChatSocketProvider',
  'xhr poll error',
  '<svg> attribute',
  '502',
  '401',
  '403',
  'ant-design-vue',
  'is deprecated',
  'InvalidStateError',
  'SockJS',
  'Clear-Site-Data',
  'Content-Security-Policy',
  'Unhandled error',
  'is not a function',
  'WebSocket connection to',
  'Failed to fetch',
]

/** Navigate and wait for the SPA shell to paint. Never use networkidle here. */
export async function navigateTo(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    null,
    { timeout: 30000 }
  )
}

/**
 * Navigate to `url` while sniffing the Authorization header off the app's own
 * traffic. Returns the `Bearer …` string for use with page.request.
 */
export async function navigateAndCaptureBearer(page, url) {
  let bearer = null
  page.on('request', (req) => {
    if (bearer) return
    const auth = req.headers()['authorization']
    if (auth && auth.startsWith('Bearer ')) bearer = auth
  })
  await navigateTo(page, url)
  await expect
    .poll(() => bearer, { timeout: 20000, message: 'no Authorization header seen' })
    .not.toBeNull()
  return bearer
}

const jsonHeaders = (bearer) => ({
  Authorization: bearer,
  Accept: 'application/json',
  'Content-Type': 'application/json',
})

/** Every field usable as an action target, as `{ key: label }`. */
export async function fetchActionTargets(page, bearer, moduleName) {
  const res = await page.request.get(`${API}/${moduleName}/formrule/supportedData`, {
    headers: jsonHeaders(bearer),
  })
  expect(res.status(), 'supportedData must be reachable').toBe(200)
  const data = await res.json()
  const map = {}
  ;(data.actionKeys || []).forEach((a) => {
    map[a.key] = a.value
  })
  return map
}

export async function listRules(page, bearer, moduleName) {
  const res = await page.request.post(`${API}/${moduleName}/formrule/search/byqual`, {
    headers: jsonHeaders(bearer),
    data: {},
  })
  expect(res.status()).toBe(200)
  const body = await res.json()
  return body.objectList || body.items || []
}

/**
 * Build a form-rule payload in the wire shape produced by
 * transformFormRuleForServer (src/data/form-rules.js).
 */
export function buildRule({
  name,
  event = 'on_form_load',
  executionOn = 'on_create_and_update',
  userType = 'all_users',
  actions = [],
  fieldsChangedTrigger = [],
  qualification = null,
  disabled = false,
}) {
  return {
    name,
    description: 'seeded by e2e — safe to delete',
    formRuleExecutionOn: executionOn,
    formRuleUserType: userType,
    formRuleEvent: event,
    tags: [],
    fieldsChangedTrigger,
    qualification,
    reversibleAction: false,
    disabled,
    actions: actions.map((a, i) => ({
      dbKeys: a.dbKeys || [a.fieldKey],
      actionType: a.actionType,
      ...(a.actionType === 'clear_value' ? { fieldKeys: a.fieldKey } : { fieldKey: a.fieldKey }),
      fieldValue: a.fieldValue ?? null,
      setFieldActionType: a.setFieldActionType,
      appendTags: a.appendTags ?? false,
      objOrder: i + 1,
    })),
  }
}

export async function createRule(page, bearer, moduleName, rule) {
  const res = await page.request.post(`${API}/${moduleName}/formrule`, {
    headers: jsonHeaders(bearer),
    data: rule,
  })
  expect(res.status(), `rule create failed: ${await res.text()}`).toBe(200)
  return (await res.json()).id
}

/** Delete is NOT module-scoped — see form-rules-api.js deleteFormRuleApi. */
export async function deleteRule(page, bearer, id) {
  const res = await page.request.delete(`${API}/formrule/${id}`, { headers: jsonHeaders(bearer) })
  expect(res.status()).toBe(200)
}

export async function setRuleDisabled(page, bearer, moduleName, ids, disabled) {
  if (!ids.length) return
  const res = await page.request.patch(`${API}/${moduleName}/formrule/bulk/update`, {
    headers: jsonHeaders(bearer),
    data: { objectIds: ids, updateMap: { disabled } },
  })
  expect(res.status(), `bulk disable=${disabled} failed`).toBe(200)
}

/**
 * Disable every rule already enabled on the instance so a seeded rule is the
 * only thing firing, and return a restore fn. Pre-existing rules would
 * otherwise write the same fields the assertions read.
 */
export async function quarantineExistingRules(page, bearer, moduleName) {
  const existing = await listRules(page, bearer, moduleName)
  const wereEnabled = existing.filter((r) => !r.disabled).map((r) => r.id)
  await setRuleDisabled(page, bearer, moduleName, wereEnabled, true)
  return async () => setRuleDisabled(page, bearer, moduleName, wereEnabled, false)
}

/** The logged-in user's profile, read from the app's own auth store. */
export async function getLoggedInUser(page) {
  return page.evaluate(() => {
    const app = document.querySelector('#app')
    const pinia = app && app.__vue_app__ && app.__vue_app__.config.globalProperties.$pinia
    const u = (pinia && pinia.state.value.auth && pinia.state.value.auth.user) || {}
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      locationId: u.locationId,
      departmentId: u.departmentId,
      managerId: u.managerId,
      contactNo: u.contactNo,
    }
  })
}

/** Resolve an id to its display name via the app's own option stores. */
export async function resolveOptionName(page, storeKey, id) {
  return page.evaluate(
    ([key, wanted]) => {
      const app = document.querySelector('#app')
      const state = app.__vue_app__.config.globalProperties.$pinia.state.value
      const store = state[key] || {}
      for (const k of Object.keys(store)) {
        const v = store[k]
        if (!Array.isArray(v)) continue
        const hit = v.find((o) => o && o.id === wanted)
        if (hit) return hit.name || hit.text || null
      }
      return null
    },
    [storeKey, id]
  )
}

/**
 * Read a module form field by its VISIBLE LABEL. Form items carry no id, name
 * or data-* attribute tying them to a field key, so the label is the only
 * handle — pair this with fetchActionTargets() to go from key to label.
 */
/** Wait until a form item with this label has actually rendered. */
export async function waitForFieldByLabel(page, label, timeout = 45000) {
  await page.waitForFunction(
    (wanted) =>
      [...document.querySelectorAll('.ant-form-item label')].some(
        (l) => l.textContent.trim() === wanted
      ),
    label,
    { timeout }
  )
}

export async function readFieldByLabel(page, label) {
  return page.evaluate((wanted) => {
    const items = [...document.querySelectorAll('.ant-form-item')]
    const el = items.find((i) => {
      const l = i.querySelector('label')
      return l && l.textContent.trim() === wanted
    })
    if (!el) return null
    const input = el.querySelector('input, textarea')
    const selected = el.querySelector('.ant-select-selection-item')
    return {
      present: true,
      value: input ? input.value : selected ? selected.textContent.trim() : null,
      required: !!el.querySelector('.ant-form-item-required'),
      disabled: input ? input.disabled : null,
    }
  }, label)
}

// ── Rule-builder helpers ────────────────────────────────────────────────────
// The pickers are readonly ant inputs whose chevron intercepts pointer events,
// so every open goes through the wrapping element, never the input itself.

/**
 * The list header renders a few seconds after the SPA shell paints, and the
 * drawer mounts asynchronously — wait for both rather than racing them.
 */
export async function openRuleEditor(page) {
  const create = page.getByRole('button', { name: /^Create .+ Form Rule$/ })
  await create.waitFor({ state: 'visible', timeout: 30000 })
  await create.click()
  await page
    .getByRole('button', { name: 'Add Action' })
    .waitFor({ state: 'visible', timeout: 20000 })
}

export async function openPicker(locator) {
  await locator.locator('..').click()
}

export async function chooseOption(page, label) {
  await page.locator(`li[aria-label="${label}"]`).click()
}

export const actionRow = (page) => page.locator('.action-input-row')

export const actionPicker = (page, index) =>
  actionRow(page).locator('input[placeholder="Select"]').nth(index)

/** Section headers in the From source list render as non-clickable menu items. */
export async function readFromSourceSections(page) {
  return page.evaluate(() => {
    const lists = [...document.querySelectorAll('ul')].filter(
      (ul) =>
        ul.offsetParent !== null &&
        /Requester Fields|Logged-in User Fields|Request Fields/.test(ul.textContent)
    )
    const out = {}
    lists.forEach((ul) => {
      const rows = [...ul.querySelectorAll('li')]
      const header = rows.find((li) => li.className.includes('cursor-default'))
      if (!header) return
      out[header.textContent.trim()] = rows
        .filter((li) => !li.className.includes('cursor-default'))
        .map((li) => li.textContent.trim())
    })
    return out
  })
}

export async function assertNoJsErrors(page, fn) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await fn()
  expect(errors.filter((m) => !KNOWN_ERRORS.some((k) => m.includes(k)))).toEqual([])
}
