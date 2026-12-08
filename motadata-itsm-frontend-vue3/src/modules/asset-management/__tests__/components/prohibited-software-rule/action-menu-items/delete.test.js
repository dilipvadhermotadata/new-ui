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

import Delete from '@/modules/asset-management/components/prohibited-software-rule/action-menu-items/delete.vue'

describe('Delete (prohibited-software-rule)', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(Delete, {
      props: { moduleName: 'software_rules' },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal starts false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing starts false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleConfirmAction without handler closes modal', () => {
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction with handleDeleteItems calls it', async () => {
    const handleDeleteItems = vi.fn(() => Promise.resolve())
    await wrapper.setProps({ handleDeleteItems })
    wrapper.vm.handleConfirmAction()
    expect(handleDeleteItems).toHaveBeenCalled()
  })
})
