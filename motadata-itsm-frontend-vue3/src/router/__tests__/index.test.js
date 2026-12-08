import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  createRouter: vi.fn(() => ({
    beforeEach: vi.fn(),
    afterEach: vi.fn(),
    onError: vi.fn(),
    beforeResolve: vi.fn(),
    push: vi.fn(),
    replace: vi.fn(),
  })),
  createWebHistory: vi.fn(() => ({})),
}))

vi.mock('../routes', () => ({
  default: vi.fn(() => []),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    loggedIn: { value: false },
    accessToken: { value: null },
  })),
  useAuthMethods: vi.fn(() => ({
    validate: vi.fn().mockResolvedValue(true),
  })),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    loadModules: vi.fn().mockResolvedValue([]),
    getModuleRoute: vi.fn(),
  })),
}))

vi.mock('nprogress/nprogress', () => ({
  default: {
    configure: vi.fn(),
    start: vi.fn(),
    done: vi.fn(),
  },
}))

vi.mock('nprogress/nprogress.css', () => ({}))

import { createRouter as createVueRouter } from 'vue-router'
import { createRouter, getRouter } from '../index'

describe('router/index', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('createRouter calls createVueRouter', () => {
    const mockPinia = {}
    createRouter(mockPinia)
    expect(createVueRouter).toHaveBeenCalled()
  })

  it('createRouter registers beforeEach guard', () => {
    const mockPinia = {}
    const router = createRouter(mockPinia)
    expect(router.beforeEach).toHaveBeenCalled()
  })

  it('createRouter returns a router with expected methods', () => {
    const mockPinia = {}
    const router = createRouter(mockPinia)
    expect(router).toBeDefined()
    expect(typeof router.beforeEach).toBe('function')
  })

  it('getRouter returns the router instance after createRouter', () => {
    const mockPinia = {}
    createRouter(mockPinia)
    const router = getRouter()
    expect(router).not.toBeNull()
    expect(typeof router.beforeEach).toBe('function')
  })

  describe('beforeEach navigation guard', () => {
    let beforeEachCallback
    let beforeResolveCallback
    let afterEachCallback

    function setupRouter() {
      vi.mocked(createVueRouter).mockReturnValue({
        beforeEach: vi.fn((fn) => { beforeEachCallback = fn }),
        beforeResolve: vi.fn((fn) => { beforeResolveCallback = fn }),
        afterEach: vi.fn((fn) => { afterEachCallback = fn }),
        onError: vi.fn(),
        push: vi.fn(),
        replace: vi.fn(),
      })
      createRouter({})
    }

    it('calls next() when route is public', async () => {
      setupRouter()
      const next = vi.fn()
      await beforeEachCallback({ meta: { public: true }, fullPath: '/login' }, { name: null }, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('calls next() when user is logged in and validation succeeds', async () => {
      const { useAuthComputed, useAuthMethods } = await import('@/state/auth/helpers')
      vi.mocked(useAuthComputed).mockReturnValue({ loggedIn: { value: true } })
      vi.mocked(useAuthMethods).mockReturnValue({ validate: vi.fn().mockResolvedValue(true) })
      setupRouter()
      const next = vi.fn()
      await beforeEachCallback({ meta: { public: false }, fullPath: '/dashboard' }, { name: 'home' }, next)
      expect(next).toHaveBeenCalledWith()
    })

    it('redirects to login when user is logged in but validation fails', async () => {
      const { useAuthComputed, useAuthMethods } = await import('@/state/auth/helpers')
      const { useModulesStore } = await import('@/state/modulesStore')
      vi.mocked(useAuthComputed).mockReturnValue({ loggedIn: { value: true } })
      vi.mocked(useAuthMethods).mockReturnValue({ validate: vi.fn().mockResolvedValue(false) })
      vi.mocked(useModulesStore).mockReturnValue({
        getModuleRoute: vi.fn(() => ({ name: 'login' })),
        loadModules: vi.fn(),
      })
      setupRouter()
      const next = vi.fn()
      await beforeEachCallback({ meta: { public: false }, fullPath: '/dashboard' }, { name: 'home' }, next)
      expect(next).toHaveBeenCalledWith({ name: 'login' })
    })

    it('redirects to login when user is not logged in', async () => {
      const { useAuthComputed } = await import('@/state/auth/helpers')
      const { useModulesStore } = await import('@/state/modulesStore')
      vi.mocked(useAuthComputed).mockReturnValue({ loggedIn: { value: false } })
      vi.mocked(useModulesStore).mockReturnValue({
        getModuleRoute: vi.fn(() => ({ name: 'login' })),
        loadModules: vi.fn(),
      })
      setupRouter()
      const next = vi.fn()
      await beforeEachCallback({ meta: { public: false }, fullPath: '/admin' }, { name: 'home' }, next)
      expect(next).toHaveBeenCalledWith({ name: 'login' })
    })

    it('redirects to login when validation throws', async () => {
      const { useAuthComputed, useAuthMethods } = await import('@/state/auth/helpers')
      const { useModulesStore } = await import('@/state/modulesStore')
      vi.mocked(useAuthComputed).mockReturnValue({ loggedIn: { value: true } })
      vi.mocked(useAuthMethods).mockReturnValue({ validate: vi.fn().mockRejectedValue(new Error('Bad token')) })
      vi.mocked(useModulesStore).mockReturnValue({
        getModuleRoute: vi.fn(() => ({ name: 'login' })),
        loadModules: vi.fn(),
      })
      setupRouter()
      const next = vi.fn()
      await beforeEachCallback({ meta: { public: false }, fullPath: '/dashboard' }, { name: 'home' }, next)
      expect(next).toHaveBeenCalledWith({ name: 'login' })
    })

    it('beforeResolve hook executes route meta.beforeResolve when present', async () => {
      setupRouter()
      const beforeResolveFn = vi.fn((to, from, next) => next())
      const next = vi.fn()
      await beforeResolveCallback(
        { matched: [{ meta: { beforeResolve: beforeResolveFn } }] },
        { name: 'home' },
        next
      )
      expect(beforeResolveFn).toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('afterEach calls NProgress.done when route is not public', async () => {
      const NProgress = (await import('nprogress/nprogress')).default
      setupRouter()
      afterEachCallback({ path: '/home', query: {}, meta: { public: false } })
      expect(NProgress.done).toHaveBeenCalled()
    })

    it('afterEach does not call NProgress.done when route is public', async () => {
      const NProgress = (await import('nprogress/nprogress')).default
      setupRouter()
      vi.clearAllMocks()
      afterEachCallback({ path: '/login', query: {}, meta: { public: true } })
      expect(NProgress.done).not.toHaveBeenCalled()
    })
  })
})
