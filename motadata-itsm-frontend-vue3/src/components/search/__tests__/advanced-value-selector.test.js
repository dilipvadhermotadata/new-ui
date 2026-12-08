import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))
vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({ isRtl: false }),
}))
vi.mock('../value-picker/service-catalog-custom-field.vue', () => ({
  default: { name: 'SeviceCatalogCustomField', template: '<div />' },
}))

import AdvancedValueSelector from '../advanced-value-selector.vue'

describe('AdvancedValueSelector', () => {
  const defaultProps = {
    source: { name: 'Status', paramName: 'status' },
    moduleName: 'request',
  }

  it('renders without errors', () => {
    const wrapper = mount(AdvancedValueSelector, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults value to object with operator', () => {
    const wrapper = mount(AdvancedValueSelector, { props: defaultProps })
    expect(wrapper.props('value')).toEqual({ operator: {} })
  })

  it('computes tagTitle from source name', () => {
    const wrapper = mount(AdvancedValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.tagTitle).toBe('Status')
  })

  it('hasValue is false when value.value is undefined', () => {
    const wrapper = mount(AdvancedValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.hasValue).toBe(false)
  })

  it('hasValue is true when value.value is defined', () => {
    const wrapper = mount(AdvancedValueSelector, {
      props: { ...defaultProps, value: { operator: {}, value: 'test' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.hasValue).toBe(true)
  })

  it('emits cancel when handleRemove is called without value', () => {
    const wrapper = mount(AdvancedValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleRemove()
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('emits remove when handleRemove is called with value', () => {
    const wrapper = mount(AdvancedValueSelector, {
      props: { ...defaultProps, value: { operator: {}, value: 'test' } },
    })
    const state = wrapper.vm.$.setupState
    state.handleRemove()
    expect(wrapper.emitted('remove')).toBeTruthy()
  })

  it('emits change and closes popover on handleChange', () => {
    const wrapper = mount(AdvancedValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleChange({ foo: 'bar' })
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([{ foo: 'bar' }])
    expect(state.isPopoverOpen).toBe(false)
  })

  it('popoverPlacment is bottomLeft for LTR', () => {
    const wrapper = mount(AdvancedValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.popoverPlacment).toBe('bottomLeft')
  })
})
