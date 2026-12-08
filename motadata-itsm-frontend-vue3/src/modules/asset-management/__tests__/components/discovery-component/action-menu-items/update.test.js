import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import UpdateAction from '@/modules/asset-management/components/discovery-component/action-menu-items/update.vue'

describe('UpdateAction', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(UpdateAction, {
      props: { updateFn: vi.fn() },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('handleClick calls updateFn', () => {
    const updateFn = vi.fn()
    const w = shallowMount(UpdateAction, {
      props: { updateFn },
      global: { plugins: [createPinia()] },
    })
    w.vm.handleClick()
    expect(updateFn).toHaveBeenCalled()
  })

  it('handleClick emits trigger', () => {
    wrapper.vm.handleClick()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('renders without updateFn', () => {
    const w = shallowMount(UpdateAction, {
      props: {},
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })
})
