import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

// Covers the table header, the resize handler and the v-model write-back,
// none of which remaining-components.test.js reaches.

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/components/table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    props: ['stickyHeaders', 'useScroll', 'minHeight'],
    emits: ['resize-done'],
    template: '<div class="resizable-table"><slot /></div>',
  },
}))
vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItem',
    props: ['modelValue', 'asTable', 'canAdd'],
    emits: ['update:modelValue'],
    template:
      '<tbody><slot v-for="(item, index) in modelValue" :key="index" :item="item" :remove="() => {}" :update="() => {}" :add="() => {}" :isLastItem="false" :isFirstItem="false" /></tbody>',
  },
}))
vi.mock('../attribute-item.vue', () => ({
  default: {
    name: 'AttributeItem',
    props: ['item', 'column', 'disabled', 'remove', 'update'],
    template: '<tr class="attribute-item" />',
  },
}))

import SelectedList from '../selected-baseline-attribute-list.vue'

const AVAILABLE = [
  { key: 'cpu', text: 'CPU' },
  { key: 'ram', text: 'RAM' },
]

const mountList = (props = {}) =>
  mount(SelectedList, {
    props: {
      availableColumns: AVAILABLE,
      modelValue: [{ key: 'cpu', value: 4, guid: 'g1' }],
      ...props,
    },
  })

describe('SelectedBaselineAttributeList — header', () => {
  it('shows a name, value and action column while editable', () => {
    const wrapper = mountList()
    const headers = wrapper.findAll('thead td').map((td) => td.text())
    expect(headers).toEqual(['attribute_name', 'value', 'action'])
  })

  it('drops the action column when disabled', () => {
    const wrapper = mountList({ disabled: true })
    expect(wrapper.findAll('thead td').map((td) => td.text())).toEqual(['attribute_name', 'value'])
  })

  it('leaves header widths unset until a resize is reported', () => {
    const wrapper = mountList()
    // `width: undefinedpx` is not valid CSS, so Vue drops the declaration
    expect(wrapper.find('thead td').attributes('style')).toBeUndefined()
  })

  it('applies the widths reported by the resize', async () => {
    const wrapper = mountList()
    await wrapper.findComponent({ name: 'ResizableTable' }).vm.$emit('resize-done', [120, 200, 100])
    expect(wrapper.findAll('thead td')[0].attributes('style')).toContain('width: 120px')
    expect(wrapper.findAll('thead td')[1].attributes('style')).toContain('width: 200px')
  })

  it('carries the declared initial width onto the action column', () => {
    const wrapper = mountList()
    expect(wrapper.findAll('thead td')[2].attributes('data-initial-width')).toBe('100px')
  })
})

describe('SelectedBaselineAttributeList — rows', () => {
  it('renders one row per selected attribute', () => {
    const wrapper = mountList({
      modelValue: [
        { key: 'cpu', value: 4, guid: 'g1' },
        { key: 'ram', value: 16, guid: 'g2' },
      ],
    })
    expect(wrapper.findAll('.attribute-item')).toHaveLength(2)
  })

  it('hands each row the matching column definition', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'AttributeItem' }).props('column')).toEqual({
      key: 'cpu',
      text: 'CPU',
    })
  })

  it('hands a row no column when the attribute is not an available column', () => {
    const wrapper = mountList({ modelValue: [{ key: 'ghost', value: 1, guid: 'g9' }] })
    expect(wrapper.findComponent({ name: 'AttributeItem' }).props('column')).toBeUndefined()
  })

  it('passes the disabled flag down to each row', () => {
    const wrapper = mountList({ disabled: true })
    expect(wrapper.findComponent({ name: 'AttributeItem' }).props('disabled')).toBe(true)
  })

  it('renders no rows for an empty selection', () => {
    expect(mountList({ modelValue: [] }).findAll('.attribute-item')).toHaveLength(0)
  })
})

describe('SelectedBaselineAttributeList — v-model', () => {
  it('exposes the current selection to the form item', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'MultipleFormItem' }).props('modelValue')).toEqual([
      { key: 'cpu', value: 4, guid: 'g1' },
    ])
  })

  it('emits the edited list upward', async () => {
    const wrapper = mountList()
    const next = [{ key: 'ram', value: 16, guid: 'g2' }]
    await wrapper.findComponent({ name: 'MultipleFormItem' }).vm.$emit('update:modelValue', next)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([next])
  })

  it('never lets the form item add rows of its own', () => {
    expect(mountList().findComponent({ name: 'MultipleFormItem' }).props('canAdd')).toBe(false)
  })
})
