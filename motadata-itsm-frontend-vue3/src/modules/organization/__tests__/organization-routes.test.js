/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, and meta for organization-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'OrgMain', template: '<div />' } }))
vi.mock('@/modules/organization/views/department-list.vue', () => ({
  default: { name: 'DepartmentList', template: '<div />' },
}))
vi.mock('@/modules/organization/views/location-list.vue', () => ({
  default: { name: 'LocationList', template: '<div />' },
}))
vi.mock('@/modules/organization/views/priority-list.vue', () => ({
  default: { name: 'PriorityList', template: '<div />' },
}))
vi.mock('@/modules/organization/views/impact-list.vue', () => ({
  default: { name: 'ImpactList', template: '<div />' },
}))
vi.mock('@/modules/organization/views/urgency-list.vue', () => ({
  default: { name: 'UrgencyList', template: '<div />' },
}))
vi.mock('@/modules/organization/views/announcement-list.vue', () => ({
  default: { name: 'AnnouncementList', template: '<div />' },
}))
vi.mock('../views/branding.vue', () => ({ default: { name: 'Branding', template: '<div />' } }))
vi.mock('@/modules/organization/views/task-type-list.vue', () => ({
  default: { name: 'TaskTypeList', template: '<div />' },
}))
vi.mock('../views/account.vue', () => ({ default: { name: 'Account', template: '<div />' } }))
vi.mock('@/modules/organization/views/system-preference.vue', () => ({
  default: { name: 'SystemPreference', template: '<div />' },
}))
vi.mock('../views/security.vue', () => ({ default: { name: 'Security', template: '<div />' } }))
vi.mock('../views/msp.vue', () => ({ default: { name: 'Msp', template: '<div />' } }))
vi.mock('@/modules/organization/views/tenant-management-list.vue', () => ({
  default: { name: 'TenantManagementList', template: '<div />' },
}))
vi.mock('@/modules/organization/views/privacy-setting.vue', () => ({
  default: { name: 'PrivacySetting', template: '<div />' },
}))
vi.mock('@/modules/organization/views/leave-management/leave-management.vue', () => ({
  default: { name: 'LeaveManagement', template: '<div />' },
}))
vi.mock('@/modules/organization/views/proxy-server-config-view.vue', () => ({
  default: { name: 'ProxyServerConfigView', template: '<div />' },
}))
vi.mock('@/modules/digital-signature/views/digital-signature-layout.vue', () => ({
  default: { name: 'DigitalSignatureLayout', template: '<div />' },
}))
vi.mock('@/modules/digital-signature/views/template-builder.vue', () => ({
  default: { name: 'TemplateBuilder', template: '<div />' },
}))

import routes from '@modules/organization/organization-routes'

describe('Organization Routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path and redirect', () => {
    expect(parentRoute.path).toBe('organization')
    expect(parentRoute.redirect).toEqual({ name: 'admin.organization.department' })
  })

  it('parent route has moduleName, titleFn, and nonLinked in meta', () => {
    expect(parentRoute.meta.moduleName).toBe('organization')
    expect(typeof parentRoute.meta.titleFn).toBe('function')
    expect(parentRoute.meta.nonLinked).toBe(true)
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines multiple child routes', () => {
    expect(Array.isArray(parentRoute.children)).toBe(true)
    expect(parentRoute.children.length).toBeGreaterThan(10)
  })

  it('all child routes have admin.organization name prefix (except cross-module digital-signature)', () => {
    const ownChildren = parentRoute.children.filter((r) => !r.name.startsWith('digital-signature'))
    expect(ownChildren.every((r) => r.name.startsWith('admin.organization.'))).toBe(true)
  })

  it('contains expected core child routes', () => {
    const names = parentRoute.children.map((r) => r.name)
    expect(names).toEqual(
      expect.arrayContaining([
        'admin.organization.department',
        'admin.organization.location',
        'admin.organization.priority',
        'admin.organization.impact',
        'admin.organization.urgency',
        'admin.organization.announcement',
        'admin.organization.branding',
        'admin.organization.task-type',
        'admin.organization.account',
        'admin.organization.system-preference',
        'admin.organization.security',
      ])
    )
  })

  it('all child routes have unique names', () => {
    const names = parentRoute.children.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('all child routes have lazy-loaded components', () => {
    expect(parentRoute.children.every((r) => typeof r.component === 'function')).toBe(true)
  })

  it('titleFn returns task-management label when route includes task-type', () => {
    const titleFn = parentRoute.meta.titleFn
    const translator = (k) => k
    expect(titleFn({ path: '/organization/task-type' }, translator)).toBe('task management')
    expect(titleFn({ path: '/organization/department' }, translator)).toBe('organization')
  })

  it('every route lazy-loads its own view component', async () => {
    const loaded = await Promise.all(
      [parentRoute, ...parentRoute.children].map(async (r) => [
        r.name || 'parent',
        (await r.component()).default.name,
      ])
    )
    expect(Object.fromEntries(loaded)).toMatchObject({
      parent: 'OrgMain',
      'admin.organization.department': 'DepartmentList',
      'admin.organization.location': 'LocationList',
      'admin.organization.priority': 'PriorityList',
      'admin.organization.impact': 'ImpactList',
      'admin.organization.urgency': 'UrgencyList',
      'admin.organization.announcement': 'AnnouncementList',
      'admin.organization.branding': 'Branding',
      'admin.organization.task-type': 'TaskTypeList',
      'admin.organization.account': 'Account',
      'admin.organization.system-preference': 'SystemPreference',
      'admin.organization.security': 'Security',
      'admin.organization.msp': 'Msp',
      'admin.organization.proxy-server-config': 'ProxyServerConfigView',
      'digital-signature-provider': 'DigitalSignatureLayout',
      'digital-signature-template-builder': 'TemplateBuilder',
    })
  })

  it('proxy server config title is built from the plural and singular translators', () => {
    const route = parentRoute.children.find(
      (r) => r.name === 'admin.organization.proxy-server-config'
    )
    const title = route.meta.titleFn(
      {},
      (k) => `t:${k}`,
      (k) => `p:${k}`
    )
    expect(title).toBe('p:proxy p:server t:configuration')
  })

  it('digital signature routes pass their props', () => {
    const provider = parentRoute.children.find((r) => r.name === 'digital-signature-provider')
    expect(provider.props).toEqual({ moduleName: 'digital-signature', initialTab: 'provider' })
    const builder = parentRoute.children.find(
      (r) => r.name === 'digital-signature-template-builder'
    )
    expect(builder.props).toBe(true)
    expect(builder.path).toBe('digital-signature/template/builder/:id?')
  })
})
