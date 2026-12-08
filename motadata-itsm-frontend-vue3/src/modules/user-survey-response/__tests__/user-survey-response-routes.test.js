import { describe, it, expect, vi } from 'vitest'

// main.vue is imported synchronously by the routes file. Stub it so we
// don't drag the whole composition into this unit test.
vi.mock('../views/main.vue', () => ({
  default: { name: 'MainView', template: '<div />' },
}))

import routes from '../user-survey-response-routes'

describe('user-survey-response routes', () => {
  const parent = routes[0]
  const child = parent.children[0]

  it('exports a single top-level route', () => {
    expect(routes).toHaveLength(1)
  })

  it('mounts on /user-survey-response', () => {
    expect(parent.path).toBe('/user-survey-response')
  })

  it('parent uses LoginLayout (this is a public page outside the app shell)', () => {
    expect(parent.meta.layout).toBe('LoginLayout')
  })

  it('parent meta carries moduleName for breadcrumbs / analytics', () => {
    expect(parent.meta.moduleName).toBe('user-survey-response')
  })

  it('parent uses a lazy container component (main.vue)', async () => {
    expect(parent.component).toBeDefined()
    // lazy loader, resolved on navigation rather than at module scope
    expect(typeof parent.component).toBe('function')
    await expect(parent.component()).resolves.toBeDefined()
  })

  it('child route is a public page (no auth required)', () => {
    expect(child.meta.public).toBe(true)
  })

  it('child route is named so it can be reached via { name }', () => {
    expect(child.name).toBe('user-survey-response')
  })

  it('child path is empty (renders at the parent path)', () => {
    expect(child.path).toBe('')
  })

  it('child component is lazy-loaded (returns a Promise / dynamic import)', () => {
    expect(typeof child.component).toBe('function')
    const result = child.component()
    expect(result).toBeInstanceOf(Promise)
  })
})
