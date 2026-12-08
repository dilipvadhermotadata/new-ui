import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'PrintTemplateMain', template: '<div />' } }))
vi.mock('../views/print-template-list.vue', () => ({ default: { name: 'PrintTemplateList', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'PrintTemplateCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'PrintTemplateEdit', template: '<div />' } }))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import routes from '../print-template-routes'

describe('print-template/print-template-routes.js', () => {
  const root = routes[0]
  const translator = (key) => key

  it('exports an array with one root route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('root path is "print-template"', () => {
    expect(root.path).toBe('print-template')
  })

  it('root meta has moduleName "print-template"', () => {
    expect(root.meta.moduleName).toBe('print-template')
  })

  it('root meta.nonLinked is true', () => {
    expect(root.meta.nonLinked).toBe(true)
  })

  describe('titleFn', () => {
    const { titleFn } = root.meta

    it('returns config.name when type is absent', () => {
      expect(titleFn({ query: {} }, translator)).toBe('print-template')
    })

    it('returns "<type> management" for a regular type like "request"', () => {
      expect(titleFn({ query: { type: 'request' } }, translator)).toBe('request management')
    })

    it('returns "asset management" when type is "asset_movement"', () => {
      expect(titleFn({ query: { type: 'asset_movement' } }, translator)).toBe('asset management')
    })

    it('returns "<type> management" for "change"', () => {
      expect(titleFn({ query: { type: 'change' } }, translator)).toBe('change management')
    })

    it('returns "purchase management" for "purchase"', () => {
      expect(titleFn({ query: { type: 'purchase' } }, translator)).toBe('purchase management')
    })
  })

  describe('children', () => {
    it('has 3 children: list, create, edit', () => {
      expect(root.children).toHaveLength(3)
    })

    it('list child has name "admin.print-template"', () => {
      const list = root.children.find((c) => c.path === '')
      expect(list.name).toBe('admin.print-template')
    })

    it('create child has name "admin.print-template.create"', () => {
      const create = root.children.find((c) => c.path === 'create')
      expect(create.name).toBe('admin.print-template.create')
    })

    it('edit child has path "edit/:moduleName/:id"', () => {
      const edit = root.children.find((c) => c.name === 'admin.print-template.edit')
      expect(edit.path).toBe('edit/:moduleName/:id')
    })

    it('list child breadcrumbKey returns plural print + template', () => {
      const list = root.children.find((c) => c.path === '')
      const pluralT = (key) => key
      const result = list.meta.breadcrumbKey({}, translator, pluralT)
      expect(result).toContain('print')
      expect(result).toContain('template')
    })
  })
})
