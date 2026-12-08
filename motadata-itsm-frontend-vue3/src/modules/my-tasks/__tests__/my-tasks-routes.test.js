import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import routes from '../my-tasks-routes.js'
import config from '../config.js'

describe('my-tasks-routes', () => {
  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
  })

  it('has exactly one top-level route', () => {
    expect(routes).toHaveLength(1)
  })

  it('top-level route path matches routePrefix', () => {
    expect(routes[0].path).toBe(`/${config.routePrefix}`)
  })

  it('top-level route has component', () => {
    expect(routes[0].component).toBeDefined()
  })

  it('top-level route meta includes moduleName', () => {
    expect(routes[0].meta).toHaveProperty('moduleName', config.name)
  })

  it('has 4 child routes', () => {
    expect(routes[0].children).toHaveLength(4)
  })

  it('default child route (list) has empty path', () => {
    const listRoute = routes[0].children.find((r) => r.name === config.routeNamePrefix)
    expect(listRoute).toBeDefined()
    expect(listRoute.path).toBe('')
  })

  it('create route is named my-tasks.create', () => {
    const createRoute = routes[0].children.find(
      (r) => r.name === `${config.routeNamePrefix}.create`
    )
    expect(createRoute).toBeDefined()
    expect(createRoute.path).toBe('create')
  })

  it('edit route has :id param', () => {
    const editRoute = routes[0].children.find((r) => r.name === `${config.routeNamePrefix}.edit`)
    expect(editRoute).toBeDefined()
    expect(editRoute.path).toBe('edit/:id')
  })

  it('view route is named my-tasks.view', () => {
    const viewRoute = routes[0].children.find((r) => r.name === `${config.routeNamePrefix}.view`)
    expect(viewRoute).toBeDefined()
    expect(viewRoute.path).toBe(':id')
  })

  it('all child routes have a component', () => {
    routes[0].children.forEach((child) => {
      expect(child.component).toBeDefined()
    })
  })
})
