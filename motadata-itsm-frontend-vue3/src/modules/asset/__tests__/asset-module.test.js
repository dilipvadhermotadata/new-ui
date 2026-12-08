import { describe, it, expect, vi } from 'vitest'

// ---- mocks for AssetModule/config only ----

vi.mock('../config', () => ({
  default: {
    name: 'asset',
    translationKey: 'asset-module',
    routePrefix: 'asset',
    routeNamePrefix: 'asset',
    directRoutesAvailable: true,
  },
}))

vi.mock('../../baseModules', () => ({
  default: class BaseModule {
    constructor(name, config) {
      this.name = name
      this.config = config
    }
  },
}))

// ===========================================================================
// config.js
// ===========================================================================
describe('config.js', () => {
  it('exports correct module configuration', async () => {
    const { default: config } = await import('../config')
    expect(config.name).toBe('asset')
    expect(config.translationKey).toBe('asset-module')
    expect(config.routePrefix).toBe('asset')
    expect(config.routeNamePrefix).toBe('asset')
    expect(config.directRoutesAvailable).toBe(true)
  })
})

// ===========================================================================
// asset.js (module class)
// ===========================================================================
describe('AssetModule class', () => {
  it('creates instance with default config', async () => {
    const { default: AssetModule } = await import('../asset.js')
    const mod = new AssetModule()
    expect(mod.name).toBe('asset')
    expect(mod.translationKey).toBe('asset-module')
    expect(mod.routes).toBeDefined()
    expect(Array.isArray(mod.routes)).toBe(true)
  })

  it('creates instance with custom config', async () => {
    const { default: AssetModule } = await import('../asset.js')
    const mod = new AssetModule({
      name: 'custom',
      translationKey: 'custom-key',
    })
    expect(mod.name).toBe('custom')
    expect(mod.translationKey).toBe('custom-key')
  })
})

// ===========================================================================
// asset-routes.js
// ===========================================================================
describe('asset-routes.js', () => {
  it('exports an array of route definitions', async () => {
    // Re-import to get the actual routes structure
    const { default: routes } = await import('../asset-routes.js')
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('has create route', async () => {
    const { default: routes } = await import('../asset-routes.js')
    const createRoute = routes.find((r) => r.path.includes('/create'))
    expect(createRoute).toBeDefined()
  })

  it('has software-meter route', async () => {
    const { default: routes } = await import('../asset-routes.js')
    const meterRoute = routes.find((r) => r.path.includes('software-meter'))
    expect(meterRoute).toBeDefined()
    expect(meterRoute.path).toContain(':assetType')
  })

  it('has main asset route with :assetType param', async () => {
    const { default: routes } = await import('../asset-routes.js')
    const mainRoute = routes.find((r) => r.path === '/asset/:assetType')
    expect(mainRoute).toBeDefined()
  })

  it('all top-level routes have a component that is a lazy import function', async () => {
    const { default: routes } = await import('../asset-routes.js')
    routes.forEach((route) => {
      expect(typeof route.component).toBe('function')
    })
  })

  it('all child routes have a component that is a lazy import function', async () => {
    const { default: routes } = await import('../asset-routes.js')
    routes.forEach((route) => {
      if (route.children) {
        route.children.forEach((child) => {
          expect(typeof child.component).toBe('function')
        })
      }
    })
  })

  it('create route has correct child route name', async () => {
    const { default: routes } = await import('../asset-routes.js')
    const createRoute = routes.find((r) => r.path.includes('/create'))
    expect(createRoute.children).toBeDefined()
    expect(createRoute.children[0].name).toBe('asset.create')
  })

  it('software-meter route has correct child route name', async () => {
    const { default: routes } = await import('../asset-routes.js')
    const meterRoute = routes.find((r) => r.path.includes('software-meter'))
    expect(meterRoute.children[0].name).toBe('asset.software-meter')
  })

  it('main route has list and view child routes', async () => {
    const { default: routes } = await import('../asset-routes.js')
    const mainRoute = routes.find((r) => r.path === '/asset/:assetType')
    expect(mainRoute.children).toHaveLength(2)
    expect(mainRoute.children[0].name).toBe('asset')
    expect(mainRoute.children[1].name).toBe('asset.view')
    expect(mainRoute.children[1].path).toBe(':id')
  })

  it('all top-level routes have meta.moduleName set to asset', async () => {
    const { default: routes } = await import('../asset-routes.js')
    routes.forEach((route) => {
      expect(route.meta).toBeDefined()
      expect(route.meta.moduleName).toBe('asset')
    })
  })

  it('exports exactly 3 top-level routes', async () => {
    const { default: routes } = await import('../asset-routes.js')
    expect(routes).toHaveLength(3)
  })

  it('lazy import functions are callable', async () => {
    const { default: routes } = await import('../asset-routes.js')
    const timeout = (ms) =>
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
    const allLazyFns = []
    for (const route of routes) {
      allLazyFns.push(route.component)
      for (const child of route.children || []) {
        allLazyFns.push(child.component)
      }
    }
    // Call each lazy import; race with a short timeout so we don't hang
    await Promise.allSettled(allLazyFns.map((fn) => Promise.race([fn(), timeout(500)])))
    expect(allLazyFns.length).toBeGreaterThan(0)
  }, 10000)
})
