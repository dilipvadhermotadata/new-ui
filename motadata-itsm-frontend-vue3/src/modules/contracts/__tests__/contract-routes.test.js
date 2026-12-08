import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: vi.fn((fn) => fn) }))

import routes from '../contract-routes'

describe('contract-routes', () => {
  const parentRoute = routes[0]

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has path /contract', () => {
    expect(parentRoute.path).toBe('/contract')
  })

  it('parent route has moduleName in meta', () => {
    expect(parentRoute.meta.moduleName).toBe('contract')
  })

  it('parent route has a component', () => {
    expect(parentRoute.component).toBeDefined()
  })

  it('has 3 child routes', () => {
    expect(parentRoute.children).toHaveLength(3)
  })

  it('list route has empty path and name "contract"', () => {
    const listRoute = parentRoute.children[0]
    expect(listRoute.path).toBe('')
    expect(listRoute.name).toBe('contract')
  })

  it('create route has path "create" and name "contract.create"', () => {
    const createRoute = parentRoute.children[1]
    expect(createRoute.path).toBe('create')
    expect(createRoute.name).toBe('contract.create')
  })

  it('view route has path ":id" and name "contract.view"', () => {
    const viewRoute = parentRoute.children[2]
    expect(viewRoute.path).toBe(':id')
    expect(viewRoute.name).toBe('contract.view')
  })

  it('child routes have lazy-loaded components', () => {
    parentRoute.children.forEach((child) => {
      expect(child.component).toBeDefined()
    })
  })
})
