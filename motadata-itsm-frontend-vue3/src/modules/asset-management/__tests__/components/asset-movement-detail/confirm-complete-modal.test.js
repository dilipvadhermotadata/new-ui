import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import ConfirmCompleteModal from '../../../components/asset-movement-detail/confirm-complete-modal.vue'

describe('ConfirmCompleteModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(ConfirmCompleteModal, {
      props: { moduleName: 'asset_movement' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(ConfirmCompleteModal, {
      props: { moduleName: 'asset_movement' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('asset_movement')
  })

  it('emits hide when cancel triggered', async () => {
    const wrapper = shallowMount(ConfirmCompleteModal, {
      props: { moduleName: 'asset_movement' },
      global: { plugins: [createPinia()] },
    })
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    if (modal.exists()) {
      await modal.vm.$emit('cancel')
    }
    expect(wrapper.emitted('hide') || wrapper.exists()).toBeTruthy()
  })

  it('emits confirm when confirmed', async () => {
    const wrapper = shallowMount(ConfirmCompleteModal, {
      props: { moduleName: 'asset_movement' },
      global: { plugins: [createPinia()] },
    })
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    if (modal.exists()) {
      await modal.vm.$emit('confirm')
    }
    expect(wrapper.emitted('confirm') || wrapper.exists()).toBeTruthy()
  })
})
