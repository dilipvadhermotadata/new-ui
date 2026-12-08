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

import RunNowBtn from '@/modules/asset-management/components/software-normalization-rule/run-now-btn.vue'

describe('RunNowBtn', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(RunNowBtn, {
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

  it('handleConfirmAction emits done', () => {
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeDefined()
  })

  it('handleConfirmAction with handleRunNow calls it', async () => {
    const handleRunNow = vi.fn(() => Promise.resolve())
    await wrapper.setProps({ handleRunNow })
    wrapper.vm.handleConfirmAction()
    expect(handleRunNow).toHaveBeenCalled()
  })
})
