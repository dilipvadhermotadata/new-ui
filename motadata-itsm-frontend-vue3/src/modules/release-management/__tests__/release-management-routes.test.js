import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ReleaseManagementMain', template: '<div />' } }))
vi.mock('../views/risk-type-list.vue', () => ({ default: { name: 'RiskTypeList', template: '<div />' } }))
vi.mock('../views/release-type-list.vue', () => ({ default: { name: 'ReleaseTypeList', template: '<div />' } }))
vi.mock('../views/reason-type-list.vue', () => ({ default: { name: 'ReasonTypeList', template: '<div />' } }))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import routes from '../release-management-routes'

describe('release-management/release-management-routes.js', () => {
  const root = routes[0]
  const t = (key) => key
  const tc = (key) => key

  it('exports an array with one root route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('root path is "release-management"', () => {
    expect(root.path).toBe('release-management')
  })

  it('root redirects to "admin.release-management.risk-type"', () => {
    expect(root.redirect).toEqual({ name: 'admin.release-management.risk-type' })
  })

  it('root meta.moduleName is "release-management"', () => {
    expect(root.meta.moduleName).toBe('release-management')
  })

  it('root meta.breadcrumbKey is "release_management"', () => {
    expect(root.meta.breadcrumbKey).toBe('release_management')
  })

  it('root meta.nonLinked is true', () => {
    expect(root.meta.nonLinked).toBe(true)
  })

  describe('children', () => {
    it('has 3 children: risk-type, release-type, reason-type', () => {
      expect(root.children).toHaveLength(3)
    })

    it('risk-type child has correct name', () => {
      expect(root.children.find((c) => c.path === 'risk-type').name).toBe(
        'admin.release-management.risk-type'
      )
    })

    it('release-type child has correct name', () => {
      expect(root.children.find((c) => c.path === 'release-type').name).toBe(
        'admin.release-management.release-type'
      )
    })

    it('reason-type child has correct name', () => {
      expect(root.children.find((c) => c.path === 'reason-type').name).toBe(
        'admin.release-management.reason-type'
      )
    })

    it('risk-type titleFn returns pluralTranslator("release_risk")', () => {
      const child = root.children.find((c) => c.path === 'risk-type')
      expect(child.meta.titleFn({}, t, tc)).toBe('release_risk')
    })

    it('release-type titleFn returns pluralTranslator("release_type")', () => {
      const child = root.children.find((c) => c.path === 'release-type')
      expect(child.meta.titleFn({}, t, tc)).toBe('release_type')
    })

    it('reason-type titleFn returns pluralTranslator("release_reason")', () => {
      const child = root.children.find((c) => c.path === 'reason-type')
      expect(child.meta.titleFn({}, t, tc)).toBe('release_reason')
    })
  })
})
