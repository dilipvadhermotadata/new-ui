import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('@/modules/change-management/views/main.vue', () => ({
  default: { name: 'ChangeManagementMain', template: '<div />' },
}))
vi.mock('@/modules/change-management/views/risk-type-list.vue', () => ({
  default: { name: 'RiskTypeList', template: '<div />' },
}))
vi.mock('@/modules/change-management/views/change-type-list.vue', () => ({
  default: { name: 'ChangeTypeList', template: '<div />' },
}))
vi.mock('@/modules/change-management/views/reason-type-list.vue', () => ({
  default: { name: 'ReasonTypeList', template: '<div />' },
}))
vi.mock('@/modules/change-management/views/target-environment-list.vue', () => ({
  default: { name: 'TargetEnvironmentList', template: '<div />' },
}))

import routes from '../change-management-routes'
import config from '../config'

describe('change-management-routes', () => {
  it('exports an array with exactly one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  describe('parent route', () => {
    const parent = routes[0]

    it('uses the config.routePrefix as path (no leading slash)', () => {
      expect(parent.path).toBe(config.routePrefix)
      expect(parent.path).toBe('change-management')
    })

    it('lazy-loads main.vue', async () => {
      expect(typeof parent.component).toBe('function')
      const mod = await parent.component()
      expect(mod.default.name).toBe('ChangeManagementMain')
    })

    it('redirects to the risk-type child by default', () => {
      expect(parent.redirect).toEqual({ name: 'admin.change-management.risk-type' })
    })

    it('declares moduleName, breadcrumbKey, and nonLinked in meta', () => {
      expect(parent.meta).toEqual({
        moduleName: 'change-management',
        breadcrumbKey: 'change_management',
        nonLinked: true,
      })
    })

    it('has 4 children', () => {
      expect(Array.isArray(parent.children)).toBe(true)
      expect(parent.children).toHaveLength(4)
    })
  })

  describe.each([
    {
      idx: 0,
      path: 'risk-type',
      name: 'admin.change-management.risk-type',
      plural: 'change_risk',
      viewName: 'RiskTypeList',
    },
    {
      idx: 1,
      path: 'change-type',
      name: 'admin.change-management.change-type',
      plural: 'change_type',
      viewName: 'ChangeTypeList',
    },
    {
      idx: 2,
      path: 'reason-type',
      name: 'admin.change-management.reason-type',
      plural: 'change_reason',
      viewName: 'ReasonTypeList',
    },
    {
      idx: 3,
      path: 'target-environment',
      name: 'admin.change-management.target-environment',
      plural: 'target_environment',
      viewName: 'TargetEnvironmentList',
    },
  ])('child route %#: $path', ({ idx, path, name, plural, viewName }) => {
    const child = () => routes[0].children[idx]

    it(`uses path "${path}"`, () => {
      expect(child().path).toBe(path)
    })

    it(`uses name "${name}"`, () => {
      expect(child().name).toBe(name)
    })

    it('lazy-loads its view component', async () => {
      expect(typeof child().component).toBe('function')
      const mod = await child().component()
      expect(mod.default.name).toBe(viewName)
    })

    it('exposes a titleFn that returns the plural translation', () => {
      const fn = child().meta.titleFn
      expect(typeof fn).toBe('function')
      const t = (key) => `T:${key}`
      const tc = (key) => `TC:${key}`
      expect(fn({}, t, tc)).toBe(`TC:${plural}`)
    })
  })
})
