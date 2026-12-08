import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouterBack = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ params: { id: '1' } })),
  useRouter: vi.fn(() => ({ back: mockRouterBack, push: vi.fn(), replace: vi.fn() })),
}))
vi.mock('@constants', () => ({ default: { PATCH: 'patch' } }))

vi.mock('../../components/detail.vue', () => ({
  default: { name: 'DetailView', template: '<div />' },
}))

import PatchView from '../view.vue'

describe('PatchView (view.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = () => {
    return shallowMount(PatchView, {
      global: {
        mocks: {
          $route: { params: { id: '1' }, meta: {} },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('handleassetDeleted calls router.back', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleassetDeleted()
    expect(mockRouterBack).toHaveBeenCalledTimes(1)
  })
})
