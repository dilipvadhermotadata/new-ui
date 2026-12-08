import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
import UtilityActionMapping from '../../brain-properties/utility-action-mapping.vue'

const mountComponent = (props = {}) =>
  shallowMount(UtilityActionMapping, {
    props: {
      modelValue: [],
      ...props,
    },
    global: {
      stubs: {
        MultipleFormItems: {
          name: 'MultipleFormItems',
          template: '<div />',
          props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
          emits: ['update:modelValue'],
        },
      },
    },
  })

describe('UtilityActionMapping', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('mapping computed returns modelValue', () => {
    const items = [{ objKey: 'k1', objValue: 'v1' }]
    const wrapper = mountComponent({ modelValue: items })
    expect(wrapper.vm.$.setupState.mapping).toEqual(items)
  })

  it('setting mapping emits update:modelValue', () => {
    const wrapper = mountComponent({ modelValue: [] })
    wrapper.vm.$.setupState.mapping = [{ objKey: 'k', objValue: 'v' }]
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
  })

  it('mapping returns empty array when modelValue is null', () => {
    const wrapper = mountComponent({ modelValue: null })
    expect(wrapper.vm.$.setupState.mapping).toEqual([])
  })
})
