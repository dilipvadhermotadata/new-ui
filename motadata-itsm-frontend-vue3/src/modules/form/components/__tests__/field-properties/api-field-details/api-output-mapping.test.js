import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import ApiOutputMapping from '../../../field-properties/api-field-details/api-output-mapping.vue'

const MultipleFormItemsStub = {
  template: '<div />',
  name: 'MultipleFormItems',
  props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
}

const mountOpts = {
  global: {
    stubs: {
      MultipleFormItems: MultipleFormItemsStub,
      FlotoFormItem: { template: '<div><slot /></div>' },
      FlotoDropdownPicker: { template: '<div />' },
      MRow: { template: '<div><slot /></div>' },
      MCol: { template: '<div><slot /></div>' },
      MIcon: true,
      MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
      FlotoAnchorLink: { template: '<a><slot /></a>' },
    },
  },
}

describe('ApiOutputMapping', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(ApiOutputMapping, mountOpts)
    expect(wrapper.exists()).toBe(true)
  })

  it('outputMapping computed getter returns modelValue', () => {
    const mapping = [{ guid: 'o1', key: 'fieldA', value: 'valueA' }]
    const wrapper = shallowMount(ApiOutputMapping, {
      props: { modelValue: mapping },
      ...mountOpts,
    })
    expect(wrapper.vm.$.setupState.outputMapping).toEqual(mapping)
  })

  it('outputMapping computed getter returns empty array when modelValue is null', () => {
    const wrapper = shallowMount(ApiOutputMapping, {
      props: { modelValue: null },
      ...mountOpts,
    })
    expect(wrapper.vm.$.setupState.outputMapping).toEqual([])
  })

  it('outputMapping computed setter emits update:modelValue', () => {
    const wrapper = shallowMount(ApiOutputMapping, {
      props: { modelValue: [] },
      ...mountOpts,
    })
    const newMapping = [{ guid: 'o2', key: 'fieldB', value: 'valueB' }]
    wrapper.vm.$.setupState.outputMapping = newMapping
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([newMapping])
  })

  it('outputMapping setter emits empty array when set to null', () => {
    const wrapper = shallowMount(ApiOutputMapping, {
      props: { modelValue: [{ guid: 'o1', key: 'k', value: 'v' }] },
      ...mountOpts,
    })
    wrapper.vm.$.setupState.outputMapping = null
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([[]])
  })

  it('disabled reactive ref defaults to false', () => {
    const wrapper = shallowMount(ApiOutputMapping, mountOpts)
    expect(wrapper.vm.$.setupState.disabled).toBe(false)
  })

  it('accepts outputMappingKeyOptions prop', () => {
    const options = [{ key: 'opt1', text: 'Option 1' }]
    const wrapper = shallowMount(ApiOutputMapping, {
      props: { outputMappingKeyOptions: options },
      ...mountOpts,
    })
    expect(wrapper.props('outputMappingKeyOptions')).toEqual(options)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(ApiOutputMapping, {
      props: { moduleName: 'request' },
      ...mountOpts,
    })
    expect(wrapper.props('moduleName')).toBe('request')
  })

  it('insertKeywordForSubject returns early if input missing', () => {
    const wrapper = shallowMount(ApiOutputMapping, mountOpts)
    expect(() =>
      wrapper.vm.$.setupState.insertKeywordForSubject(
        { keyword: '{x}' },
        vi.fn(),
        { key: 'unknown' }
      )
    ).not.toThrow()
  })

  it('insertKeywordForSubject calls updateFn when input present', () => {
    const wrapper = shallowMount(ApiOutputMapping, mountOpts)
    const container = document.createElement('div')
    container.id = 'subject-myKey'
    const input = document.createElement('input')
    input.value = 'Hello'
    container.appendChild(input)
    document.body.appendChild(container)
    Object.defineProperty(input, 'selectionStart', {
      writable: true,
      value: 1,
    })
    const updateFn = vi.fn()
    wrapper.vm.$.setupState.insertKeywordForSubject(
      { keyword: '{KW}' },
      updateFn,
      { key: 'myKey' }
    )
    expect(updateFn).toHaveBeenCalled()
    document.body.removeChild(container)
  })

  it('subjectKeywordSelectorHide focuses input when present', () => {
    const wrapper = shallowMount(ApiOutputMapping, mountOpts)
    const container = document.createElement('div')
    container.id = 'subject-hideKey'
    const input = document.createElement('input')
    container.appendChild(input)
    document.body.appendChild(container)
    const focusSpy = vi.spyOn(input, 'focus')
    wrapper.vm.$.setupState.subjectKeywordSelectorHide({ key: 'hideKey' })
    expect(focusSpy).toHaveBeenCalled()
    document.body.removeChild(container)
  })

  it('subjectKeywordSelectorHide is safe when input missing', () => {
    const wrapper = shallowMount(ApiOutputMapping, mountOpts)
    expect(() =>
      wrapper.vm.$.setupState.subjectKeywordSelectorHide({ key: 'doesNotExist' })
    ).not.toThrow()
  })
})
