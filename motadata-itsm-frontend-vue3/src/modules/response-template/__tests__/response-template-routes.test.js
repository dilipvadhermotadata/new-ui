import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../views/main.vue', () => ({ default: { name: 'ResponseTemplateMain', template: '<div />' } }))
vi.mock('../views/response-template-container.vue', () => ({ default: { name: 'ResponseTemplateContainer', template: '<div />' } }))
vi.mock('../views/create.vue', () => ({ default: { name: 'ResponseTemplateCreate', template: '<div />' } }))
vi.mock('../views/edit.vue', () => ({ default: { name: 'ResponseTemplateEdit', template: '<div />' } }))

import routes from '../response-template-routes'

const t = (key) => key
const tc = (key) => key

describe('response-template-routes', () => {
  const root = routes[0]

  // ── Root route ──────────────────────────────────────────────
  it('exports an array with one root route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('root path is response-template', () => {
    expect(root.path).toBe('response-template')
  })

  it('root component is a lazy import function', () => {
    expect(typeof root.component).toBe('function')
  })

  it('root meta.moduleName is response-template', () => {
    expect(root.meta.moduleName).toBe('response-template')
  })

  it('root meta.nonLinked is true', () => {
    expect(root.meta.nonLinked).toBe(true)
  })

  // ── titleFn ────────────────────────────────────────────────
  it('titleFn uses moduleName param when present', () => {
    const result = root.meta.titleFn({ params: { moduleName: 'change' } }, t, tc)
    expect(result).toBe('change management')
  })

  it('titleFn defaults to request when moduleName param is absent', () => {
    const result = root.meta.titleFn({ params: {} }, t, tc)
    expect(result).toBe('request management')
  })

  // ── Children ───────────────────────────────────────────────
  it('has 3 child routes', () => {
    expect(root.children).toHaveLength(3)
  })

  it('list child has empty path and name admin.response-template', () => {
    const list = root.children[0]
    expect(list.path).toBe('')
    expect(list.name).toBe('admin.response-template')
  })

  it('create child has path create and name admin.response-template.create', () => {
    const create = root.children[1]
    expect(create.path).toBe('create')
    expect(create.name).toBe('admin.response-template.create')
  })

  it('edit child has path :id and name admin.response-template.edit', () => {
    const edit = root.children[2]
    expect(edit.path).toBe(':id')
    expect(edit.name).toBe('admin.response-template.edit')
  })

  it('all child components are lazy import functions', () => {
    root.children.forEach((child) => {
      expect(typeof child.component).toBe('function')
    })
  })
})
