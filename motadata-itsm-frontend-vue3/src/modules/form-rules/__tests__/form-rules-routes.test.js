import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'FormRulesMain', template: '<div />' } }))
vi.mock('../views/custom-script.vue', () => ({ default: { name: 'CustomScript', template: '<div />' } }))
vi.mock('../views/list.vue', () => ({ default: { name: 'FormRulesList', template: '<div />' } }))

import routes from '../form-rules-routes'

describe('form-rules routes', () => {
  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  const root = routes[0]

  it('root route path is form-rules', () => {
    expect(root.path).toBe('form-rules')
  })

  it('root route has a lazy-loaded component', () => {
    expect(typeof root.component).toBe('function')
  })

  it('root route meta has moduleName form-rules', () => {
    expect(root.meta.moduleName).toBe('form-rules')
  })

  it('root route meta has breadcrumbKey', () => {
    expect(root.meta.breadcrumbKey).toBe('form-rules')
  })

  it('root route meta has nonLinked true', () => {
    expect(root.meta.nonLinked).toBe(true)
  })

  it('root route meta titleFn returns automation string for custom-script path', () => {
    const route = { path: '/form-rules/custom-script', params: {} }
    const translator = (k) => k
    const title = root.meta.titleFn(route, translator)
    expect(title).toBe('automation')
  })

  it('root route meta titleFn returns module name string for module route', () => {
    const route = { path: '/form-rules/request', params: { moduleName: 'request' } }
    const translator = (k) => k
    const title = root.meta.titleFn(route, translator)
    expect(title).toContain('request')
    expect(title).toContain('management')
  })

  it('has 2 children', () => {
    expect(root.children).toHaveLength(2)
  })

  it('first child is custom-script route', () => {
    const child = root.children[0]
    expect(child.path).toBe('custom-script')
    expect(child.name).toBe('admin.form-rules.custom-script')
    expect(typeof child.component).toBe('function')
  })

  it('second child is :moduleName route', () => {
    const child = root.children[1]
    expect(child.path).toBe(':moduleName')
    expect(child.name).toBe('admin.form-rules')
    expect(typeof child.component).toBe('function')
  })

  it('custom-script child meta breadcrumbKey function returns plural custom_script', () => {
    const child = root.children[0]
    const result = child.meta.breadcrumbKey({}, (k) => k, (k) => k)
    expect(result).toBe('custom_script')
  })

  it(':moduleName child meta breadcrumbKey includes moduleName and form_rule', () => {
    const child = root.children[1]
    const route = { params: { moduleName: 'request' } }
    const result = child.meta.breadcrumbKey(route, (k) => k, (k) => k)
    expect(result).toContain('request')
    expect(result).toContain('form_rule')
  })

  // ── Covers the fallback branch (line 19: !moduleKey) ───────────────────
  it('titleFn falls back to translated config.name when path is not custom-script AND no moduleName param', () => {
    const route = { path: '/form-rules', params: {} }
    const result = root.meta.titleFn(route, (k) => k)
    expect(result).toBe('form-rules')
  })

  it('titleFn returns translated config.name when params.moduleName is empty string', () => {
    const route = { path: '/form-rules/anything', params: { moduleName: '' } }
    const result = root.meta.titleFn(route, (k) => k)
    expect(result).toBe('form-rules')
  })

  // ── Thunk invocation (covers the `() => import(...)` arrow bodies) ─────
  it('root component thunk returns a Promise when invoked', () => {
    const result = root.component()
    expect(result).toBeInstanceOf(Promise)
    result.catch(() => {})
  })

  it('all child component thunks return Promises when invoked', () => {
    for (const child of root.children) {
      const result = child.component()
      expect(result).toBeInstanceOf(Promise)
      result.catch(() => {})
    }
  })
})
