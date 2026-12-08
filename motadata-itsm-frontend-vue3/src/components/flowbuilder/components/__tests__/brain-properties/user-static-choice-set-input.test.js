import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'set-guid'),
}))
import UserStaticChoiceSetInput from '../../brain-properties/user-static-choice-set-input.vue'

const stubs = {
  MultipleFormItems: {
    name: 'MultipleFormItems',
    template: '<div />',
    props: ['modelValue', 'buttonSize', 'showIcon'],
    emits: ['update:modelValue'],
  },
  UserStaticChoiceItemRow: {
    name: 'UserStaticChoiceItemRow',
    template: '<div />',
    props: ['item', 'itemIndex', 'remove', 'update'],
  },
}

describe('UserStaticChoiceSetInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(UserStaticChoiceSetInput, {
      props: { modelValue: [{ guid: 'g1', objKey: 'k1', objValue: 'v1' }] },
      global: { stubs },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('options computed returns modelValue', () => {
    const items = [{ guid: 'g1', objKey: 'k', objValue: 'v' }]
    const wrapper = shallowMount(UserStaticChoiceSetInput, {
      props: { modelValue: items },
      global: { stubs },
    })
    expect(wrapper.vm.$.setupState.options).toEqual(items)
  })

  it('setting options emits update:modelValue', () => {
    const wrapper = shallowMount(UserStaticChoiceSetInput, {
      props: { modelValue: [] },
      global: { stubs },
    })
    const newItems = [{ guid: 'g2', objKey: 'x', objValue: 'y' }]
    wrapper.vm.$.setupState.options = newItems
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(newItems)
  })
})
