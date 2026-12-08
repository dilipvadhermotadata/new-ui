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

describe('OutputMapping (plugin-mapping)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(slotProps, {
      item: { guid: 'g1', key: '', value: '' },
      remove: vi.fn(),
      add: vi.fn(),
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

  it('emits update:modelValue with outputMapping when set', async () => {
    const wrapper = mount(OutputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.outputMapping = [{ key: 'f2', value: 'v2' }]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([{ key: 'f2', value: 'v2' }])
  })

  it('defaults outputMapping to empty array when modelValue is undefined', () => {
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

  describe('rendered row', () => {
    it('add and remove links call their callbacks', () => {
      const wrapper = mount(OutputMapping, { props: defaultProps })
      const links = wrapper.findAllComponents({ name: 'FlotoAnchorLink' })
      links[0].vm.$emit('click')
      links[1].vm.$emit('click')
      expect(slotProps.add).toHaveBeenCalledTimes(1)
      expect(slotProps.remove).toHaveBeenCalledTimes(1)
    })

    it('writes key and value picks back onto the row item', () => {
      const wrapper = mount(OutputMapping, { props: defaultProps })
      const pickers = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
      pickers[0].vm.$emit('update:modelValue', 'field1')
      pickers[1].vm.$emit('update:modelValue', 'val1')
      expect(slotProps.item).toMatchObject({ key: 'field1', value: 'val1' })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      items.find((i) => i.vm.$attrs.label === 'key').vm.$emit('update:modelValue', 'k')
      items.find((i) => i.vm.$attrs.label === 'value').vm.$emit('update:modelValue', 'v')
      expect(slotProps.item).toMatchObject({ key: 'k', value: 'v' })
    })
  })
})
