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
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'new-guid'),
}))

import SyncRuleActionInputList from '../../../components/asset-type/sync-rule-action-input-list.vue'

describe('SyncRuleActionInputList', () => {
  const defaultModelValue = [{ guid: 'guid1', qualifications: { groups: [], operators: [] }, fieldMapping: [] }]
  const actionOptions = []
  const qualificationOptions = []

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(SyncRuleActionInputList, {
      props: { modelValue: defaultModelValue, max: 3, moduleName: 'asset', actionOptions, qualificationOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts modelValue prop', () => {
    const wrapper = shallowMount(SyncRuleActionInputList, {
      props: { modelValue: defaultModelValue, max: 3, moduleName: 'asset', actionOptions, qualificationOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('modelValue')).toEqual(defaultModelValue)
  })

  it('accepts max prop', () => {
    const wrapper = shallowMount(SyncRuleActionInputList, {
      props: { modelValue: defaultModelValue, max: 5, moduleName: 'asset', actionOptions, qualificationOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('max')).toBe(5)
  })

  it('addSyncRuleAction emits update:modelValue with new item', () => {
    const wrapper = shallowMount(SyncRuleActionInputList, {
      props: { modelValue: defaultModelValue, max: 3, moduleName: 'asset', actionOptions, qualificationOptions },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.addSyncRuleAction()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toHaveLength(2)
  })

  it('removeResponseSyncRuleAction emits update:modelValue without item', () => {
    const wrapper = shallowMount(SyncRuleActionInputList, {
      props: { modelValue: defaultModelValue, max: 3, moduleName: 'asset', actionOptions, qualificationOptions },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.removeResponseSyncRuleAction('guid1')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toHaveLength(0)
  })
})
