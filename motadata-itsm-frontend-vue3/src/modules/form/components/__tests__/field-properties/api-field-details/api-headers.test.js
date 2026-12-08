import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import ApiHeaders from '../../../field-properties/api-field-details/api-headers.vue'

const MultipleFormItemsStub = {
  template: '<div />',
  name: 'MultipleFormItems',
  props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
}

describe('ApiHeaders', () => {
  const mountOpts = {
    global: {
      stubs: {
        MultipleFormItems: MultipleFormItemsStub,
        FlotoFormItem: { template: '<div><slot /></div>' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MIcon: true,
        MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        FlotoAnchorLink: { template: '<a><slot /></a>' },
      },
    },
  }

  it('renders without errors', () => {
    const wrapper = shallowMount(ApiHeaders, mountOpts)
    expect(wrapper.exists()).toBe(true)
  })

  it('headers computed getter returns modelValue', () => {
    const headers = [{ guid: 'h1', key: 'Content-Type', value: 'application/json' }]
    const wrapper = shallowMount(ApiHeaders, {
      props: { modelValue: headers },
      ...mountOpts,
    })
    expect(wrapper.vm.$.setupState.headers).toEqual(headers)
  })

  it('headers computed getter returns empty array when modelValue is null', () => {
    const wrapper = shallowMount(ApiHeaders, {
      props: { modelValue: null },
      ...mountOpts,
    })
    expect(wrapper.vm.$.setupState.headers).toEqual([])
  })

  it('headers computed setter emits update:modelValue', () => {
    const wrapper = shallowMount(ApiHeaders, {
      props: { modelValue: [] },
      ...mountOpts,
    })
    const newHeaders = [{ guid: 'h2', key: 'Authorization', value: 'Bearer token' }]
    wrapper.vm.$.setupState.headers = newHeaders
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([newHeaders])
  })

  it('headers setter emits empty array when set to null', () => {
    const wrapper = shallowMount(ApiHeaders, {
      props: { modelValue: [{ guid: 'h1', key: 'k', value: 'v' }] },
      ...mountOpts,
    })
    wrapper.vm.$.setupState.headers = null
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([[]])
  })

  it('disabled reactive ref defaults to false', () => {
    const wrapper = shallowMount(ApiHeaders, mountOpts)
    expect(wrapper.vm.$.setupState.disabled).toBe(false)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(ApiHeaders, {
      props: { moduleName: 'request' },
      ...mountOpts,
    })
    expect(wrapper.props('moduleName')).toBe('request')
  })
})
