import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}))

const mockRoute = vi.hoisted(() => ({
  fullPath: '/admin/auto-assignment',
}))

const preferenceState = vi.hoisted(() => ({
  myAllowedModules: ['admin.automation', 'admin'],
}))

const modulesStoreState = vi.hoisted(() => ({
  setCurrentModule: vi.fn(),
}))

const technicianMethods = vi.hoisted(() => ({
  fetchTechnicians: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: preferenceState.myAllowedModules },
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: modulesStoreState.setCurrentModule,
  }),
}))

vi.mock('@/state/technician', () => ({
  useTechnicianMethods: () => ({
    fetchTechnicians: technicianMethods.fetchTechnicians,
  }),
}))

import Main from '../views/main.vue'

const mountMain = () =>
  mount(Main, {
    global: {
      stubs: {
        FlotoModule: { template: '<div class="floto-module-stub"><slot /></div>' },
        RouterView: { template: '<div class="router-view-stub" />' },
      },
    },
  })

describe('auto-assignment views/main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    preferenceState.myAllowedModules = ['admin.automation', 'admin']
    modulesStoreState.setCurrentModule = vi.fn()
    technicianMethods.fetchTechnicians = vi.fn().mockResolvedValue(undefined)
  })

  describe('when user lacks admin.automation permission', () => {
    beforeEach(() => {
      preferenceState.myAllowedModules = ['admin']
    })

    it('redirects to 404', () => {
      mountMain()
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
    })

    it('keeps the RouterView hidden', () => {
      const wrapper = mountMain()
      expect(wrapper.find('.router-view-stub').exists()).toBe(false)
    })
  })

  describe('when user has admin.automation permission', () => {
    it('does not redirect to 404', () => {
      mountMain()
      expect(mockRouter.replace).not.toHaveBeenCalled()
    })

    it('renders the RouterView', () => {
      const wrapper = mountMain()
      expect(wrapper.find('.router-view-stub').exists()).toBe(true)
    })

    it('calls modulesStore.setCurrentModule on mount', async () => {
      mountMain()
      await flushPromises()
      expect(modulesStoreState.setCurrentModule).toHaveBeenCalledWith('auto-assignment')
    })

    it('calls fetchTechnicians on mount', async () => {
      mountMain()
      await flushPromises()
      expect(technicianMethods.fetchTechnicians).toHaveBeenCalledTimes(1)
    })
  })
})
