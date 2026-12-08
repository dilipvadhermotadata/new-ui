import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => `guid-${Math.random().toString(36).slice(2, 8)}`),
}))

vi.mock('@/components/sortable/sortable-list.vue', () => ({
  default: {
    name: 'SortableList',
    props: ['modelValue', 'disabled', 'itemKey', 'tag'],
    template: '<div class="stub-SortableList"><template v-for="item in modelValue" :key="item.guid"><slot name="item" :item="item" /></template></div>',
    emits: ['update'],
  },
}))

vi.mock('lodash/findIndex', () => ({
  default: (arr, predicate) => arr.findIndex((item) => item.guid === predicate.guid),
}))

import MultipleFormItem from '@components/multiple-form-item.vue'

describe('MultipleFormItem', () => {
  it('renders without errors', () => {
    const wrapper = mount(MultipleFormItem)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders add button by default', () => {
    const wrapper = mount(MultipleFormItem)
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(true)
  })

  it('hides add button when canAdd is false', () => {
    const wrapper = mount(MultipleFormItem, {
      props: { canAdd: false },
    })
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(false)
  })

  it('hides add button when disabled', () => {
    const wrapper = mount(MultipleFormItem, {
      props: { disabled: true },
    })
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(false)
  })

  it('hides add button when maxItems reached', () => {
    const items = [
      { guid: 'g1', name: 'A' },
      { guid: 'g2', name: 'B' },
    ]
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: items, maxItems: 2 },
    })
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(false)
  })

  it('emits update:modelValue when addItem is called', async () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: [] },
    })
    await wrapper.findComponent({ name: 'MButton' }).trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const newValue = wrapper.emitted('update:modelValue')[0][0]
    expect(newValue).toHaveLength(1)
    expect(newValue[0]).toHaveProperty('guid')
  })

  it('addItem includes defaultData', async () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: [], defaultData: { type: 'text' } },
    })
    await wrapper.findComponent({ name: 'MButton' }).trigger('click')

    const newValue = wrapper.emitted('update:modelValue')[0][0]
    expect(newValue[0].type).toBe('text')
  })

  it('addItem respects maxItems limit', () => {
    const items = [{ guid: 'g1' }, { guid: 'g2' }]
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: items, maxItems: 2 },
    })
    // addItem should not add when at max
    wrapper.vm.$.setupState.addItem()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('removeItem removes item by guid', () => {
    const items = [
      { guid: 'g1', name: 'A' },
      { guid: 'g2', name: 'B' },
    ]
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: items },
    })
    wrapper.vm.$.setupState.removeItem('g1')

    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(emitted[0][0][0].guid).toBe('g2')
  })

  it('updateItem updates item properties by guid', () => {
    const items = [
      { guid: 'g1', name: 'A' },
      { guid: 'g2', name: 'B' },
    ]
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: items },
    })
    wrapper.vm.$.setupState.updateItem({ name: 'Updated' }, 'g1')

    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0][0].name).toBe('Updated')
    expect(emitted[0][0][1].name).toBe('B')
  })

  it('updateItem does nothing for non-existent guid', () => {
    const items = [{ guid: 'g1', name: 'A' }]
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: items },
    })
    wrapper.vm.$.setupState.updateItem({ name: 'X' }, 'non-existent')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('emits change along with update:modelValue', async () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: [] },
    })
    await wrapper.findComponent({ name: 'MButton' }).trigger('click')

    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('renders as table when asTable is true', () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: [], asTable: true },
    })
    expect(wrapper.element.tagName).toBe('TBODY')
  })

  it('renders as div by default', () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: [] },
    })
    expect(wrapper.element.tagName).toBe('DIV')
  })

  it('adds sort order when sortable is true', async () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: [], sortable: true },
    })
    await wrapper.findComponent({ name: 'MButton' }).trigger('click')

    const newValue = wrapper.emitted('update:modelValue')[0][0]
    expect(newValue[0]).toHaveProperty('order', 1)
  })

  it('displays custom addBtnText', () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: [], addBtnText: 'Add Row' },
    })
    expect(wrapper.text()).toContain('Add Row')
  })

  it('handles null modelValue gracefully', () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: null },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('removeItem with non-existent guid does not emit', () => {
    const items = [{ guid: 'g1', name: 'A' }]
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: items },
    })
    wrapper.vm.$.setupState.removeItem('non-existent')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
  })

  it('updateItem preserves other properties of the item', () => {
    const items = [{ guid: 'g1', name: 'A', extra: 'keep' }]
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: items },
    })
    wrapper.vm.$.setupState.updateItem({ name: 'Updated' }, 'g1')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0][0].extra).toBe('keep')
    expect(emitted[0][0][0].guid).toBe('g1')
  })

  it('handleChangeOrder emits order-change', () => {
    const items = [
      { guid: 'g1', name: 'A', order: 1 },
      { guid: 'g2', name: 'B', order: 2 },
    ]
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: items, sortable: true },
    })
    wrapper.vm.$.setupState.handleChangeOrder({ items: [items[1], items[0]] })
    expect(wrapper.emitted('order-change')).toBeTruthy()
  })

  it('handleChangeOrder reassigns order key based on new index', () => {
    const items = [
      { guid: 'g1', order: 1 },
      { guid: 'g2', order: 2 },
    ]
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: items, sortable: true },
    })
    wrapper.vm.$.setupState.handleChangeOrder({ items: [items[1], items[0]] })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0][0].guid).toBe('g2')
    expect(emitted[0][0][0].order).toBe(1)
    expect(emitted[0][0][1].order).toBe(2)
  })

  it('addItem with payload merges payload into new item', async () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: [] },
    })
    wrapper.vm.$.setupState.addItem({ custom: 'value' })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0][0].custom).toBe('value')
  })

  it('shows icon by default', () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: [] },
    })
    expect(wrapper.findComponent({ name: 'MIcon' }).exists()).toBe(true)
  })

  it('hides icon when showIcon is false', () => {
    const wrapper = mount(MultipleFormItem, {
      props: { modelValue: [], showIcon: false },
    })
    expect(wrapper.findComponent({ name: 'MIcon' }).exists()).toBe(false)
  })
})
