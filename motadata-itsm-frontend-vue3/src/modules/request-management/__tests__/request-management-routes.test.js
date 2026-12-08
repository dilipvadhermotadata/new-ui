import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'RequestManagementMain', template: '<div />' } }))
vi.mock('../views/priority-matrix-page.vue', () => ({ default: { name: 'PriorityMatrixPage', template: '<div />' } }))
vi.mock('../views/feedback-setting.vue', () => ({ default: { name: 'FeedbackSetting', template: '<div />' } }))
vi.mock('../views/email-command-settings.vue', () => ({ default: { name: 'EmailCommandSettings', template: '<div />' } }))
vi.mock('../views/source-list.vue', () => ({ default: { name: 'SourceList', template: '<div />' } }))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import routes from '../request-management-routes'

describe('request-management/request-management-routes.js', () => {
  const root = routes[0]
  const t = (key) => key

  it('exports an array with one root route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('root path is "request-management"', () => {
    expect(root.path).toBe('request-management')
  })

  it('root redirects to "admin.request-management.matrix"', () => {
    expect(root.redirect).toEqual({ name: 'admin.request-management.matrix' })
  })

  it('root meta.moduleName is "request-management"', () => {
    expect(root.meta.moduleName).toBe('request-management')
  })

  it('root meta.breadcrumbKey is "request"', () => {
    expect(root.meta.breadcrumbKey).toBe('request')
  })

  it('root meta.nonLinked is true', () => {
    expect(root.meta.nonLinked).toBe(true)
  })

  describe('titleFn', () => {
    it('uses route.params.moduleName when provided', () => {
      const result = root.meta.titleFn({ params: { moduleName: 'incident' } }, t)
      expect(result).toBe('incident management')
    })

    it('falls back to "request" when moduleName is absent', () => {
      const result = root.meta.titleFn({ params: {} }, t)
      expect(result).toBe('request management')
    })
  })

  describe('children', () => {
    it('has 4 children', () => {
      expect(root.children).toHaveLength(4)
    })

    it('priority/matrix child has correct name', () => {
      const child = root.children.find((c) => c.path === 'priority/matrix')
      expect(child.name).toBe('admin.request-management.matrix')
    })

    it('feedback-setting child has correct name', () => {
      const child = root.children.find((c) => c.path === 'feedback-setting')
      expect(child.name).toBe('admin.request-management.feedback_setting')
    })

    it('email-command-settings child has correct name', () => {
      const child = root.children.find((c) => c.path === 'email-command-settings')
      expect(child.name).toBe('admin.request-management.email_command_settings')
    })

    it('source child has correct name', () => {
      const child = root.children.find((c) => c.path === 'source')
      expect(child.name).toBe('admin.request-management.source')
    })

    it('all children have lazy-loaded components', () => {
      root.children.forEach((child) => {
        expect(typeof child.component).toBe('function')
      })
    })

    it('all children have breadcrumbKey in meta', () => {
      root.children.forEach((child) => {
        expect(child.meta.breadcrumbKey).toBeDefined()
      })
    })
  })
})
