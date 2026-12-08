import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key, tc: (key) => key }),
}))

import ExportFormat from '@components/export-format.vue'

const MRadioGroupStub = {
  name: 'MRadioGroup',
  props: ['modelValue', 'asButton', 'options', 'disabled'],
  emits: ['update:modelValue'],
  template: '<div class="stub-MRadioGroup" />',
}

describe('ExportFormat', () => {
  const wrap = (props = {}) =>
    mount(ExportFormat, { props, global: { stubs: { MRadioGroup: MRadioGroupStub } } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('renders MRadioGroup stub', () => {
    expect(wrap().find('.stub-MRadioGroup').exists()).toBe(true)
  })

  it('passes disabled prop', () => {
    expect(wrap({ disabled: true }).findComponent({ name: 'MRadioGroup' }).props('disabled')).toBe(true)
  })

  it('uses default options (pdf, excel)', () => {
    const opts = wrap().findComponent({ name: 'MRadioGroup' }).props('options')
    expect(opts).toEqual([
      { text: 'pdf', value: 'pdf' },
      { text: 'excel', value: 'excel' },
    ])
  })

  it('uses custom options', () => {
    const custom = [{ text: 'CSV', value: 'csv' }]
    expect(wrap({ options: custom }).findComponent({ name: 'MRadioGroup' }).props('options')).toEqual(custom)
  })

  it('passes value as modelValue', () => {
    expect(wrap({ value: 'pdf' }).findComponent({ name: 'MRadioGroup' }).props('modelValue')).toBe('pdf')
  })

  it('emits change on modelValue update', async () => {
    const w = wrap({ value: 'pdf' })
    await w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'excel')
    expect(w.emitted('change')?.[0]).toEqual(['excel'])
  })
})
