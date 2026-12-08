import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockSetCurrentModule = vi.fn()

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: mockSetCurrentModule,
    getModuleRoute: vi.fn(() => ({ name: 'test' })),
  }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/change-model/request', params: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
}))

import MainView from '../main.vue'

const mountMain = () =>
  shallowMount(MainView, {
    global: {
      mocks: { $route: { fullPath: '/change-model/request', params: {} } },
    },
  })

describe('views/main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders FlotoModule wrapper', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('calls modulesStore.setCurrentModule with change-model on setup', () => {
    mountMain()
    expect(mockSetCurrentModule).toHaveBeenCalledWith('change-model')
  })

  it('calls setCurrentModule exactly once', () => {
    mountMain()
    expect(mockSetCurrentModule).toHaveBeenCalledOnce()
  })
})
