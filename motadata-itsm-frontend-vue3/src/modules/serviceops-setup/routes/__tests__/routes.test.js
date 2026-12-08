/**
 * Test type: Unit (route config)
 * Covers: route definition, path, name, layout meta, public flag.
 */
import { describe, it, expect } from 'vitest'
import routes from '@modules/serviceops-setup/routes/routes'

describe('ServiceOps Setup Routes', () => {
  const route = routes[0]

  it('exports a single route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('uses the configured /serviceops-setup absolute path', () => {
    expect(route.path).toBe('/serviceops-setup')
  })

  it('has name matching routeNamePrefix from config', () => {
    expect(route.name).toBe('serviceops-setup')
  })

  it('uses lazy-loaded component', () => {
    expect(typeof route.component).toBe('function')
  })

  it('renders inside LoginLayout (no nav)', () => {
    expect(route.meta.layout).toBe('LoginLayout')
  })

  it('is not a public route (auth required)', () => {
    expect(route.meta.public).toBe(false)
  })

  it('exposes a static title', () => {
    expect(route.meta.title).toBe('ServiceOps Setup')
  })

  it('lazy-loaded component is an async function returning a Promise', () => {
    const result = route.component()
    expect(result).toBeInstanceOf(Promise)
  })
})
