import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const route = vi.hoisted(() => ({ params: {}, fullPath: '/project/task/7' }))
const replace = vi.hoisted(() => vi.fn())
const isLoggedIn = vi.hoisted(() => vi.fn())
const getRedirectionUrl = vi.hoisted(() => vi.fn())
const getModuleRoute = vi.hoisted(() => vi.fn((module, name, extra) => ({ name, ...extra })))

vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ replace }),
}))
vi.mock('@/utils/auth', () => ({ isLoggedIn }))
vi.mock('@/modules/project/project-api', () => ({ getRedirectionUrl }))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({ getModuleRoute }) }))

import UserLandingView from '../user-landing-view.vue'

describe('user-landing-view.vue', () => {
  let locationReplace
  const originalLocation = window.location

  beforeEach(() => {
    vi.clearAllMocks()
    route.params = { id: '7', moduleName: 'project' }
    route.fullPath = '/project/task/7'
    isLoggedIn.mockReturnValue(true)
    getRedirectionUrl.mockResolvedValue('/project/7/task/12')
    // jsdom won't let location.replace be spied on directly; swap the whole object.
    locationReplace = vi.fn()
    delete window.location
    window.location = { ...originalLocation, replace: locationReplace }
  })

  afterEach(() => {
    window.location = originalLocation
  })

  it('shows a spinner while it works out where to send the user', () => {
    expect(mount(UserLandingView).find('#loading-patch-btn').exists()).toBe(true)
  })

  describe('when signed out', () => {
    beforeEach(() => isLoggedIn.mockReturnValue(false))

    it('sends the user to login instead of resolving the deep link', async () => {
      mount(UserLandingView)
      await flushPromises()
      expect(getModuleRoute).toHaveBeenCalledWith('auth', 'login', {
        query: { redirectFrom: '/project/task/7' },
      })
      expect(replace).toHaveBeenCalledWith({
        name: 'login',
        query: { redirectFrom: '/project/task/7' },
      })
    })

    it('does not ask the server for a redirection url', async () => {
      mount(UserLandingView)
      await flushPromises()
      expect(getRedirectionUrl).not.toHaveBeenCalled()
    })

    it('carries the full path so login can return the user to the deep link', async () => {
      route.fullPath = '/project/task/7?tab=comments'
      mount(UserLandingView)
      await flushPromises()
      expect(getModuleRoute.mock.calls[0][2].query.redirectFrom).toBe(
        '/project/task/7?tab=comments'
      )
    })
  })

  describe('when signed in', () => {
    it('resolves the deep link from the module and id in the route', async () => {
      mount(UserLandingView)
      await flushPromises()
      expect(getRedirectionUrl).toHaveBeenCalledWith('project', '7')
    })

    it('hard-navigates to the resolved url, since it may leave the SPA', async () => {
      mount(UserLandingView)
      await flushPromises()
      expect(locationReplace).toHaveBeenCalledWith('/project/7/task/12')
      expect(replace).not.toHaveBeenCalled()
    })

    it('falls back to 404 when the server resolves nothing', async () => {
      getRedirectionUrl.mockResolvedValue(undefined)
      mount(UserLandingView)
      await flushPromises()
      expect(replace).toHaveBeenCalledWith({ name: '404' })
      expect(locationReplace).not.toHaveBeenCalled()
    })

    it('treats an empty url as nothing resolved', async () => {
      getRedirectionUrl.mockResolvedValue('')
      mount(UserLandingView)
      await flushPromises()
      expect(replace).toHaveBeenCalledWith({ name: '404' })
    })

    it('falls back to 404 when the lookup fails', async () => {
      getRedirectionUrl.mockRejectedValue(new Error('boom'))
      mount(UserLandingView)
      await flushPromises()
      expect(replace).toHaveBeenCalledWith({ name: '404' })
    })

    it('passes undefined params straight through rather than guessing', async () => {
      route.params = {}
      mount(UserLandingView)
      await flushPromises()
      expect(getRedirectionUrl).toHaveBeenCalledWith(undefined, undefined)
    })
  })
})
