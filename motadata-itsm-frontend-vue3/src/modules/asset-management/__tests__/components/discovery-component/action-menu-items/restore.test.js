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

import Restore from '@/modules/asset-management/components/discovery-component/action-menu-items/restore.vue'

describe('Restore', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(Restore, {
      props: {
        moduleName: 'agent',
        handleRestoreItems: vi.fn(() => Promise.resolve()),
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

  it('triggerAction emits trigger', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction calls handleRestoreItems and emits done', async () => {
    const handleRestoreItems = vi.fn(() => Promise.resolve())
    const w = shallowMount(Restore, {
      props: { moduleName: 'agent', handleRestoreItems },
      global: { plugins: [createPinia()] },
    })
    await w.vm.handleConfirmAction()
    expect(handleRestoreItems).toHaveBeenCalled()
    expect(w.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction without handleRestoreItems closes modal', () => {
    const w = shallowMount(Restore, {
      props: { moduleName: 'agent' },
      global: { plugins: [createPinia()] },
    })
    w.vm.handleConfirmAction()
    expect(w.vm.showModal).toBe(false)
  })
})
