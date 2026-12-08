/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for patch-management-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('@/modules/patch-management/views/main.vue', () => ({
  default: { name: 'PatchManagementMain', template: '<div />' },
}))
vi.mock('@/modules/patch-management/views/patch-administration.vue', () => ({
  default: { name: 'PatchAdministration', template: '<div />' },
}))
vi.mock('@/modules/patch-management/views/deployment-management.vue', () => ({
  default: { name: 'DeploymentManagement', template: '<div />' },
}))
vi.mock('@/modules/patch-management/views/deployment-policy-configuration/list.vue', () => ({
  default: { name: 'DeploymentPolicyList', template: '<div />' },
}))
vi.mock('@/modules/patch-management/views/system-health-settings.vue', () => ({
  default: { name: 'SystemHealthSettings', template: '<div />' },
}))
vi.mock('@/modules/patch-management/views/create-computer-groups.vue', () => ({
  default: { name: 'CreateComputerGroups', template: '<div />' },
}))
vi.mock('@/modules/patch-management/views/red-hat-patch-settings.vue', () => ({
  default: { name: 'RedHatPatchSettings', template: '<div />' },
}))

import routes from '@modules/patch-management/patch-management-routes'

describe('Patch Management Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path and redirect function', () => {
    expect(parentRoute.path).toBe('patch-management')
    expect(typeof parentRoute.redirect).toBe('function')
    expect(parentRoute.redirect()).toEqual({ name: 'admin.patch-management.patch-settings' })
  })

  it('parent route has moduleName, breadcrumbKey, and nonLinked in meta', () => {
    expect(parentRoute.meta).toEqual({
      moduleName: 'patch-management',
      breadcrumbKey: 'patch_management',
      nonLinked: true,
    })
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines seven child routes', () => {
    expect(parentRoute.children).toHaveLength(7)
  })

  it('all child routes have admin.patch-management name prefix', () => {
    expect(parentRoute.children.every((r) => r.name.startsWith('admin.patch-management.'))).toBe(
      true
    )
  })

  it('contains expected child route names', () => {
    const names = parentRoute.children.map((r) => r.name)
    expect(names).toEqual(
      expect.arrayContaining([
        'admin.patch-management.patch-settings',
        'admin.patch-management.deployment-management',
        'admin.patch-management.deployment-policy',
        'admin.patch-management.system-health-settings',
        'admin.patch-management.create-computer-groups',
        'admin.patch-management.edit-computer-groups',
        'admin.patch-management.red-hat-patch-settings',
      ])
    )
  })

  it('edit-computer-groups route has :id param', () => {
    const editRoute = parentRoute.children.find(
      (r) => r.name === 'admin.patch-management.edit-computer-groups'
    )
    expect(editRoute.path).toBe('edit-computer-groups/:id')
  })

  it('all child routes have unique names', () => {
    const names = parentRoute.children.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('all child routes have lazy-loaded components', () => {
    expect(parentRoute.children.every((r) => typeof r.component === 'function')).toBe(true)
  })

  it('lazy components resolve to their view modules', async () => {
    const loaded = await Promise.all(
      [parentRoute, ...parentRoute.children].map((r) => r.component())
    )
    expect(loaded.map((m) => m.default.name)).toEqual([
      'PatchManagementMain',
      'PatchAdministration',
      'DeploymentManagement',
      'DeploymentPolicyList',
      'SystemHealthSettings',
      'CreateComputerGroups',
      'CreateComputerGroups',
      'RedHatPatchSettings',
    ])
  })

  it('titleFn returns the plural translation of each page title key', () => {
    const plural = vi.fn((key) => `plural:${key}`)
    const titles = parentRoute.children
      .filter((r) => r.meta.titleFn)
      .map((r) => r.meta.titleFn({}, vi.fn(), plural))
    expect(titles).toEqual([
      'plural:patch_administration',
      'plural:deployment_management',
      'plural:deployment_policy',
      'plural:system_health_settings',
      'plural:red_hat_patch_settings',
    ])
  })

  it('computer group routes carry no title function', () => {
    const groupRoutes = parentRoute.children.filter((r) => r.path.includes('computer-groups'))
    expect(groupRoutes).toHaveLength(2)
    expect(groupRoutes.every((r) => r.meta.titleFn === undefined)).toBe(true)
  })
})
