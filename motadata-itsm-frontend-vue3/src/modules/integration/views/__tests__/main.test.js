import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
  useRoute: vi.fn(() => ({ params: {}, query: {}, meta: {} })),
  RouterView: { name: 'RouterView', template: '<div />' },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    setCurrentModule: vi.fn(),
  })),
}))

import Main from '../main.vue'
import { useModulesStore } from '@/state/modulesStore'

const globalMocks = {
  $route: { fullPath: '/integration' },
}

describe('IntegrationMain', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(Main, { global: { mocks: globalMocks } })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls setCurrentModule with integration on mount', () => {
    const setCurrentModule = vi.fn()
    vi.mocked(useModulesStore).mockReturnValueOnce({ setCurrentModule })
    shallowMount(Main, { global: { mocks: globalMocks } })
    expect(setCurrentModule).toHaveBeenCalledWith('integration')
  })
})
