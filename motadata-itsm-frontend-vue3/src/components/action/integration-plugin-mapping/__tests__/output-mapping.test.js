import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const { slotProps } = vi.hoisted(() => ({ slotProps: {} }))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
    emits: ['update:modelValue'],
    setup: () => ({ slotProps }),
    template:
      '<div class="multiple-form-items"><slot name="add-item" :add="slotProps.add" /><slot v-bind="slotProps" /></div>',
  },
}))

import OutputMapping from '../output-mapping.vue'

describe('OutputMapping (integration-plugin-mapping)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(slotProps, {
      item: { guid: 'g1', key: '', value: '' },
      remove: vi.fn(),
      add: vi.fn(),
      update: vi.fn(),
    })
  })

  const defaultProps = {
    modelValue: [],
    outputMappingOptions: [{ key: 'field1', text: 'Field One' }],
    outputMappingValueOptions: [{ key: 'val1', text: 'Value One' }],
  }

  it('renders without errors', () => {
    const wrapper = mount(OutputMapping, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads outputMapping from modelValue', () => {
    const wrapper = mount(OutputMapping, {
      props: { ...defaultProps, modelValue: [{ key: 'f1', value: 'v1' }] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.outputMapping).toEqual([{ key: 'f1', value: 'v1' }])
  })

  it('emits update:modelValue when outputMapping is set', async () => {
    const wrapper = mount(OutputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.outputMapping = [{ key: 'f2', value: 'v2' }]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([{ key: 'f2', value: 'v2' }])
  })

  it('defaults to empty array when modelValue is undefined', () => {
    const wrapper = mount(OutputMapping, { props: { ...defaultProps, modelValue: undefined } })
    const state = wrapper.vm.$.setupState
    expect(state.outputMapping).toEqual([])
  })

  it('emits empty array when setting outputMapping to null', async () => {
    const wrapper = mount(OutputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.outputMapping = null
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([])
  })

  it('disabled is false by default', () => {
    const wrapper = mount(OutputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.disabled).toBe(false)
  })

  it('renderCount starts at 1', () => {
    const wrapper = mount(OutputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.renderCount).toBe(1)
  })

  it('handleKeyChange increments renderCount', () => {
    const wrapper = mount(OutputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const initial = state.renderCount
    const updateFn = vi.fn()
    state.handleKeyChange('new_key', updateFn, { key: 'old' })
    expect(state.renderCount).toBe(initial + 1)
    expect(updateFn).toHaveBeenCalledWith({ value: '' })
  })

  describe('rendered row', () => {
    it('add link calls the add callback', () => {
      const wrapper = mount(OutputMapping, { props: defaultProps })
      wrapper.findAllComponents({ name: 'FlotoAnchorLink' })[0].vm.$emit('click')
      expect(slotProps.add).toHaveBeenCalledTimes(1)
    })

    it('remove link calls the remove callback', () => {
      const wrapper = mount(OutputMapping, { props: defaultProps })
      wrapper.findAllComponents({ name: 'FlotoAnchorLink' })[1].vm.$emit('click')
      expect(slotProps.remove).toHaveBeenCalledTimes(1)
    })

    it('changing the key clears the value and bumps the value field render key', async () => {
      const wrapper = mount(OutputMapping, { props: defaultProps })
      const before = wrapper.vm.$.setupState.renderCount
      wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'field1')
      await wrapper.vm.$nextTick()
      expect(slotProps.update).toHaveBeenCalledWith({ value: '' })
      expect(wrapper.vm.$.setupState.renderCount).toBe(before + 1)
    })

    it('writes key and value edits back onto the row item', () => {
      const wrapper = mount(OutputMapping, { props: defaultProps })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      items.find((i) => i.vm.$attrs.label === 'key').vm.$emit('update:modelValue', 'k')
      expect(slotProps.item.key).toBe('k')
      items.find((i) => i.vm.$attrs.label === 'value').vm.$emit('update:modelValue', 'v')
      expect(slotProps.item.value).toBe('v')
      wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'k2')
      expect(slotProps.item.key).toBe('k2')
      wrapper.findComponent({ name: 'MAutoComplete' }).vm.$emit('update:modelValue', 'v2')
      expect(slotProps.item.value).toBe('v2')
    })
  })
})
