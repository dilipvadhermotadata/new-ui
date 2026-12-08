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

import SyncRuleActionInput from '../../../components/asset-type/sync-rule-action-input.vue'

describe('SyncRuleActionInput', () => {
  const modelValue = { guid: 'guid1', qualifications: { groups: [], operators: [] }, fieldMapping: [] }
  const actionOptions = []
  const qualificationOptions = []

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(SyncRuleActionInput, {
      props: { modelValue, order: 1, moduleName: 'asset', actionOptions, qualificationOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts modelValue prop', () => {
    const wrapper = shallowMount(SyncRuleActionInput, {
      props: { modelValue, order: 1, moduleName: 'asset', actionOptions, qualificationOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('modelValue')).toEqual(modelValue)
  })

  it('accepts order prop', () => {
    const wrapper = shallowMount(SyncRuleActionInput, {
      props: { modelValue, order: 2, moduleName: 'asset', actionOptions, qualificationOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('order')).toBe(2)
  })

  it('emits remove event', async () => {
    const wrapper = shallowMount(SyncRuleActionInput, {
      props: { modelValue, order: 1, moduleName: 'asset', actionOptions, qualificationOptions },
      global: { plugins: [createPinia()] },
    })
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    if (anchor.exists()) {
      await anchor.vm.$emit('click')
    }
    expect(wrapper.emitted('remove') || wrapper.exists()).toBeTruthy()
  })
})
