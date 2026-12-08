/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, meta, and breadcrumbKey for registry-template-routes.js
 */
import { describe, it, expect, vi } from 'vitest'

// Mock all lazily-loaded views so calling component() resolves synchronously
vi.mock('@/modules/registry-template/views/main.vue', () => ({
  default: { name: 'RegistryTemplateMain', template: '<div />' },
}))
vi.mock('@/modules/registry-template/views/list.vue', () => ({
  default: { name: 'RegistryTemplateList', template: '<div />' },
}))
vi.mock('@/modules/registry-template/views/create.vue', () => ({
  default: { name: 'CreateRegistryTemplate', template: '<div />' },
}))
vi.mock('@/modules/registry-template/views/edit.vue', () => ({
  default: { name: 'EditRegistryTemplate', template: '<div />' },
}))

import routes from '@modules/registry-template/registry-template-routes'

describe('Registry Template Routes', () => {
  const parentRoute = routes[0]

  it('exports a single parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent path uses the configured prefix (no leading slash)', () => {
    expect(parentRoute.path).toBe('registry-template')
  })

  it('parent has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('parent meta carries moduleName and breadcrumbKey "patch_management"', () => {
    expect(parentRoute.meta).toEqual({
      moduleName: 'registry-template',
      breadcrumbKey: 'patch_management',
    })
  })

  it('defines three child routes', () => {
    expect(parentRoute.children).toHaveLength(3)
  })

  describe('child routes', () => {
    it('list route is the default (empty path) with breadcrumbKey', () => {
      const child = parentRoute.children[0]
      expect(child.path).toBe('')
      expect(child.name).toBe('admin.registry-template')
      expect(child.meta).toEqual({ breadcrumbKey: 'registry_template' })
      expect(typeof child.component).toBe('function')
    })

    it('create route', () => {
      const child = parentRoute.children[1]
      expect(child.path).toBe('create')
      expect(child.name).toBe('admin.registry-template.create')
      expect(child.meta).toEqual({})
      expect(typeof child.component).toBe('function')
    })

    it('edit route uses :id param', () => {
      const child = parentRoute.children[2]
      expect(child.path).toBe('edit/:id')
      expect(child.name).toBe('admin.registry-template.edit')
      expect(child.meta).toEqual({})
      expect(typeof child.component).toBe('function')
    })

    it('all child route names are unique', () => {
      const names = parentRoute.children.map((r) => r.name)
      expect(new Set(names).size).toBe(names.length)
    })
  })

  describe('lazy-loaded components resolve to the correct views', () => {
    it('parent resolves to RegistryTemplateMain', async () => {
      const mod = await parentRoute.component()
      expect(mod.default.name).toBe('RegistryTemplateMain')
    })

    it('list child resolves to RegistryTemplateList', async () => {
      const mod = await parentRoute.children[0].component()
      expect(mod.default.name).toBe('RegistryTemplateList')
    })

    it('create child resolves to CreateRegistryTemplate', async () => {
      const mod = await parentRoute.children[1].component()
      expect(mod.default.name).toBe('CreateRegistryTemplate')
    })

    it('edit child resolves to EditRegistryTemplate', async () => {
      const mod = await parentRoute.children[2].component()
      expect(mod.default.name).toBe('EditRegistryTemplate')
    })
  })
})
