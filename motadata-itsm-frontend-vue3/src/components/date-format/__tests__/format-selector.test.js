import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../option-map', () => ({
  dateTimeFormatOptions: () => [
    { text: 'YYYY-MM-DD HH:mm', key: 'YYYY-MM-DD HH:mm', value: 'YYYY-MM-DD HH:mm' },
  ],
  dateFormatOptions: () => [{ text: 'YYYY-MM-DD', key: 'YYYY-MM-DD', value: 'YYYY-MM-DD' }],
  timeFormatOptions: () => [{ text: 'HH:mm', key: 'HH:mm', value: 'HH:mm' }],
}))

import FormatSelector from '../format-selector.vue'

describe('FormatSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'dateTime' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('displayOptions includes dateTime options + custom for dateTime format', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'dateTime' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.displayOptions).toHaveLength(2)
    expect(state.displayOptions[0].key).toBe('YYYY-MM-DD HH:mm')
    expect(state.displayOptions[1].key).toBe('custom')
  })

  it('displayOptions includes date options for date format', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'date' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.displayOptions[0].key).toBe('YYYY-MM-DD')
  })

  it('displayOptions includes time options for time format', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'time' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.displayOptions[0].key).toBe('HH:mm')
  })

  it('handleValueChange sets timeType and emits', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'dateTime' },
    })
    const state = wrapper.vm.$.setupState
    state.handleValueChange('YYYY-MM-DD HH:mm')
    expect(state.timeType).toBe('YYYY-MM-DD HH:mm')
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe('YYYY-MM-DD HH:mm')
  })

  it('handleValueChange with custom does not set formValue', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'dateTime' },
    })
    const state = wrapper.vm.$.setupState
    state.handleValueChange('custom')
    expect(state.timeType).toBe('custom')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('datePreview returns formatted date for standard format', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'dateTime' },
    })
    const state = wrapper.vm.$.setupState
    state.timeType = 'YYYY-MM-DD'
    expect(state.datePreview).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('datePreview uses formValue for custom type', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'dateTime' },
    })
    const state = wrapper.vm.$.setupState
    state.timeType = 'custom'
    state.formValue = 'DD/MM/YYYY'
    expect(state.datePreview).toMatch(/^\d{2}\/\d{2}\/\d{4}$/)
  })

  it('datePreview is undefined when no format selected', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'dateTime' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.datePreview).toBeUndefined()
  })

  it('detects custom format on mount when modelValue does not match options', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'dateTime', modelValue: 'DD-MMM-YYYY' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.timeType).toBe('custom')
    expect(state.formValue).toBe('DD-MMM-YYYY')
  })

  it('detects standard format on mount when modelValue matches option', () => {
    const wrapper = mount(FormatSelector, {
      props: { format: 'dateTime', modelValue: 'YYYY-MM-DD HH:mm' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.timeType).toBe('YYYY-MM-DD HH:mm')
  })
})
