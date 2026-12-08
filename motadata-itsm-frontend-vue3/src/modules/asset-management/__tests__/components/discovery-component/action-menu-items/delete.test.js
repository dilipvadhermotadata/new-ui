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

import Delete from '@/modules/asset-management/components/discovery-component/action-menu-items/delete.vue'

describe('Delete', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(Delete, {
      props: {
        moduleName: 'agent',
        handleDeleteItems: vi.fn(() => Promise.resolve()),
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal defaults to false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing defaults to false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction calls handleDeleteItems and emits done', async () => {
    const handleDeleteItems = vi.fn(() => Promise.resolve())
    const w = shallowMount(Delete, {
      props: { moduleName: 'agent', handleDeleteItems },
      global: { plugins: [createPinia()] },
    })
    await w.vm.handleConfirmAction()
    expect(handleDeleteItems).toHaveBeenCalled()
    expect(w.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction works without handleDeleteItems', () => {
    const w = shallowMount(Delete, {
      props: { moduleName: 'agent' },
      global: { plugins: [createPinia()] },
    })
    expect(() => w.vm.handleConfirmAction()).not.toThrow()
  })
})
