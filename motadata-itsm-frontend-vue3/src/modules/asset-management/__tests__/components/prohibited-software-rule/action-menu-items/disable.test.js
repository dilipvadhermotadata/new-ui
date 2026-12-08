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

import Disable from '@/modules/asset-management/components/prohibited-software-rule/action-menu-items/disable.vue'

describe('Disable (prohibited-software-rule)', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(Disable, {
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

  it('handleConfirmAction emits done', () => {
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeDefined()
  })

  it('handleConfirmAction without handler closes modal', () => {
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction with handleDisableItems calls it', async () => {
    const handleDisableItems = vi.fn(() => Promise.resolve())
    await wrapper.setProps({ handleDisableItems })
    wrapper.vm.handleConfirmAction()
    expect(handleDisableItems).toHaveBeenCalled()
  })
})
