import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── lazy-loader.js tests ───────────────────────────────────────────────────
// Partial mock — the rest of Vue (ref, computed, …) must stay real because modules
// pulled in by ../index.js use them at import time.
vi.mock('vue', async (importOriginal) => ({
  ...(await importOriginal()),
  defineAsyncComponent: vi.fn((config) => config),
}))

describe('lazy-loader', () => {
  let lazyLoadView
  let defineAsyncComponent

  beforeEach(async () => {
    vi.resetModules()
    const vue = await import('vue')
    defineAsyncComponent = vue.defineAsyncComponent
    // Bypass the global @router/lazy-loader stub from src/tests/setup.js
    const mod = await vi.importActual('../lazy-loader.js')
    lazyLoadView = mod.default
  })

  it('calls defineAsyncComponent', () => {
    const loader = () => Promise.resolve({})
    lazyLoadView(loader)
    expect(defineAsyncComponent).toHaveBeenCalled()
  })

  it('passes the loader function in the config', () => {
    const loader = () => Promise.resolve({})
    const config = lazyLoadView(loader)
    expect(config.loader).toBe(loader)
  })

  it('sets delay to 400', () => {
    const loader = () => Promise.resolve({})
    lazyLoadView(loader)
    const config = defineAsyncComponent.mock.calls[0][0]
    expect(config.delay).toBe(400)
  })

  it('sets timeout to 10000', () => {
    const loader = () => Promise.resolve({})
    lazyLoadView(loader)
    const config = defineAsyncComponent.mock.calls[0][0]
    expect(config.timeout).toBe(10000)
  })

  it('has a loadingComponent', () => {
    const loader = () => Promise.resolve({})
    lazyLoadView(loader)
    const config = defineAsyncComponent.mock.calls[0][0]
    expect(config.loadingComponent).toBeDefined()
    expect(typeof config.loadingComponent).toBe('function')
  })

  it('has an errorComponent', () => {
    const loader = () => Promise.resolve({})
    lazyLoadView(loader)
    const config = defineAsyncComponent.mock.calls[0][0]
    expect(config.errorComponent).toBeDefined()
    expect(typeof config.errorComponent).toBe('function')
  })
})

// ─── routes.js tests ────────────────────────────────────────────────────────
describe('routes', () => {
  let getRoutes

  const mockModuleRoute = { path: '/test-module', name: 'test-module' }
  const mockGetRoutes = vi.fn(() => [mockModuleRoute])
  const mockModulesStore = {
    availableModules: [{ getRoutes: mockGetRoutes }],
  }

  beforeEach(async () => {
    vi.resetModules()

    vi.doMock('../../state/modulesStore', () => ({
      useModulesStore: vi.fn(() => mockModulesStore),
    }))

    const mod = await import('../routes.js')
    getRoutes = mod.default
  })

  it('returns an array of routes', () => {
    const routes = getRoutes('fakePinia')
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('has a home redirect route at path "/"', () => {
    const routes = getRoutes('fakePinia')
    const home = routes.find((r) => r.path === '/')
    expect(home).toBeDefined()
    expect(home.name).toBe('home')
    expect(home.redirect).toBe('/support-portal/home')
  })

  it('has a 404 catch-all route', () => {
    const routes = getRoutes('fakePinia')
    const catchAll = routes.find((r) => r.path === '/:pathMatch(.*)*')
    expect(catchAll).toBeDefined()
    expect(catchAll.redirect).toBe('/404')
  })

  it('has a report-chart-render public route', () => {
    const routes = getRoutes('fakePinia')
    const chartRender = routes.find((r) => r.name === 'report-chart-render')
    expect(chartRender).toBeDefined()
    expect(chartRender.path).toBe('/report-chart-render')
    expect(chartRender.meta.public).toBe(true)
  })

  it('has a print-barcode route', () => {
    const routes = getRoutes('fakePinia')
    const barcode = routes.find((r) => r.name === 'print-barcode')
    expect(barcode).toBeDefined()
    expect(barcode.path).toBe('/print-barcode')
  })

  it('includes moduleRoutes from store', () => {
    const routes = getRoutes('fakePinia')
    const moduleRoute = routes.find((r) => r.name === 'test-module')
    expect(moduleRoute).toBeDefined()
    expect(moduleRoute.path).toBe('/test-module')
  })
})

// ─── index.js (createRouter / getRouter) tests ──────────────────────────────
describe('createRouter / getRouter', () => {
  let createRouter, getRouter

  const mockBeforeEach = vi.fn()
  const mockBeforeResolve = vi.fn()
  const mockAfterEach = vi.fn()
  const mockRouterInstance = {
    beforeEach: mockBeforeEach,
    beforeResolve: mockBeforeResolve,
    afterEach: mockAfterEach,
    onError: vi.fn(),
    push: vi.fn(),
    replace: vi.fn(),
  }

  beforeEach(async () => {
    vi.resetModules()

    vi.doMock('vue-router', () => ({
      createRouter: vi.fn(() => mockRouterInstance),
      createWebHistory: vi.fn(() => 'mockHistory'),
    }))

    vi.doMock('@/state/auth/helpers', () => ({
      useAuthComputed: vi.fn(() => ({ loggedIn: { value: false } })),
      useAuthMethods: vi.fn(() => ({ validate: vi.fn() })),
    }))

    vi.doMock('../routes', () => ({
      default: vi.fn(() => []),
    }))

    vi.doMock('nprogress/nprogress', () => ({
      default: { start: vi.fn(), done: vi.fn(), configure: vi.fn() },
    }))

    vi.doMock('@/state/modulesStore', () => ({
      useModulesStore: vi.fn(() => ({
        getModuleRoute: vi.fn(),
      })),
    }))

    const mod = await import('../index.js')
    createRouter = mod.createRouter
    getRouter = mod.getRouter
  })

  it('createRouter returns a router object', () => {
    const router = createRouter('fakePinia')
    expect(router).toBeDefined()
    expect(router).toBe(mockRouterInstance)
  })

  it('getRouter returns null before createRouter is called', async () => {
    // Re-import a fresh module so routerInstance is null
    vi.resetModules()

    vi.doMock('vue-router', () => ({
      createRouter: vi.fn(() => mockRouterInstance),
      createWebHistory: vi.fn(() => 'mockHistory'),
    }))
    vi.doMock('@/state/auth/helpers', () => ({
      useAuthComputed: vi.fn(() => ({ loggedIn: { value: false } })),
      useAuthMethods: vi.fn(() => ({ validate: vi.fn() })),
    }))
    vi.doMock('../routes', () => ({
      default: vi.fn(() => []),
    }))
    vi.doMock('nprogress/nprogress', () => ({
      default: { start: vi.fn(), done: vi.fn(), configure: vi.fn() },
    }))
    vi.doMock('@/state/modulesStore', () => ({
      useModulesStore: vi.fn(() => ({
        getModuleRoute: vi.fn(),
      })),
    }))

    const freshMod = await import('../index.js')
    expect(freshMod.getRouter()).toBeNull()
  })

  it('getRouter returns router instance after createRouter is called', () => {
    const router = createRouter('fakePinia')
    expect(getRouter()).toBe(router)
  })

  it('router has beforeEach guard', () => {
    createRouter('fakePinia')
    expect(mockBeforeEach).toHaveBeenCalled()
  })
})
