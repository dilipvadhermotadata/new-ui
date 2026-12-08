import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@components/sortable/sortable-list.vue', () => ({
  default: {
    name: 'SortableList',
    props: ['modelValue', 'tag', 'handle'],
    emits: ['update:modelValue', 'change', 'update'],
    template:
      '<div class="sortable-list"><slot v-for="item in modelValue" name="item" :item="item" /></div>',
  },
}))

import ColumnSelector from '../column-selector.vue'

const columns = [
  { key: 'subject', name: 'Subject' },
  { key: 'status', name: 'Status' },
  { key: 'priority', name: 'Priority', disabled: true },
  { key: 'assignee', name: 'Assignee' },
]

describe('ColumnSelector', () => {
  it('renders without errors', () => {
    const wrapper = mount(ColumnSelector, {
      props: { availableColumns: columns, columnOrder: ['subject', 'status'] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes apply and isSelected', () => {
    const wrapper = mount(ColumnSelector, {
      props: { availableColumns: columns, columnOrder: [] },
    })
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.apply).toBe('function')
    expect(typeof exposed.isSelected).toBe('function')
  })

  it('initializes selectedColumns from columnOrder', () => {
    const wrapper = mount(ColumnSelector, {
      props: { availableColumns: columns, columnOrder: ['subject', 'status'] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectedColumns.map((c) => c.key)).toEqual(['subject', 'status'])
  })

  it('remainingColumns excludes selectedColumns and disabled', () => {
    const wrapper = mount(ColumnSelector, {
      props: { availableColumns: columns, columnOrder: ['subject'] },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.remainingColumns.map((c) => c.key)
    expect(keys).not.toContain('subject')
    expect(keys).not.toContain('priority') // disabled
    expect(keys).toContain('status')
    expect(keys).toContain('assignee')
  })

  it('filteredRemainingColumns filters by searchTerm', async () => {
    const wrapper = mount(ColumnSelector, {
      props: { availableColumns: columns, columnOrder: [] },
    })
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'status'
    await wrapper.vm.$nextTick()
    const keys = state.filteredRemainingColumns.map((c) => c.key)
    expect(keys).toContain('status')
    expect(keys).not.toContain('assignee')
  })

  it('changeSelectedColumn adds column when isSelected is true', async () => {
    const wrapper = mount(ColumnSelector, {
      props: { availableColumns: columns, columnOrder: [] },
    })
    const state = wrapper.vm.$.setupState
    state.changeSelectedColumn(true, { key: 'subject', name: 'Subject' })
    await wrapper.vm.$nextTick()
    expect(state.selectedColumns.some((c) => c.key === 'subject')).toBe(true)
  })

  it('changeSelectedColumn removes column when isSelected is false', async () => {
    const wrapper = mount(ColumnSelector, {
      props: { availableColumns: columns, columnOrder: ['subject'] },
    })
    const state = wrapper.vm.$.setupState
    state.changeSelectedColumn(false, { key: 'subject', name: 'Subject' })
    await wrapper.vm.$nextTick()
    expect(state.selectedColumns.some((c) => c.key === 'subject')).toBe(false)
  })

  it('isSelected returns true for selected column name', () => {
    const wrapper = mount(ColumnSelector, {
      props: { availableColumns: columns, columnOrder: ['subject'] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isSelected('Subject')).toBe(true)
    expect(state.isSelected('Assignee')).toBe(false)
  })

  it('apply emits change with combined disabled + selected columns', async () => {
    const wrapper = mount(ColumnSelector, {
      props: { availableColumns: columns, columnOrder: ['priority', 'subject'] },
    })
    const state = wrapper.vm.$.setupState
    state.dropdownRef = { hide: vi.fn() }
    state.apply()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
    const emitted = wrapper.emitted('change')[0][0]
    // priority is disabled, subject is selected
    const keys = emitted.map((c) => c.key)
    expect(keys).toContain('priority')
    expect(keys).toContain('subject')
  })

  it('handleOrderChange updates selectedColumns', async () => {
    const wrapper = mount(ColumnSelector, {
      props: { availableColumns: columns, columnOrder: ['subject', 'status'] },
    })
    const state = wrapper.vm.$.setupState
    const reordered = [
      { key: 'status', name: 'Status' },
      { key: 'subject', name: 'Subject' },
    ]
    state.handleOrderChange({ items: reordered })
    await wrapper.vm.$nextTick()
    expect(state.selectedColumns[0].key).toBe('status')
  })

  describe('selection limit', () => {
    const manyColumns = Array.from({ length: 20 }, (_, i) => ({
      key: `c${i}`,
      name: `Column ${i}`,
    }))
    const keys = (n) => manyColumns.slice(0, n).map((c) => c.key)

    it('defaults maxSelectable to 15', () => {
      const wrapper = mount(ColumnSelector, {
        props: { availableColumns: manyColumns, columnOrder: [] },
      })
      expect(wrapper.props('maxSelectable')).toBe(15)
    })

    it('allows selecting beyond 10 columns up to 15', () => {
      const onChange = vi.fn()
      const wrapper = mount(ColumnSelector, {
        props: { availableColumns: manyColumns, columnOrder: keys(10), onChange },
      })
      const state = wrapper.vm.$.setupState
      for (const column of manyColumns.slice(10, 15)) {
        state.changeSelectedColumn(true, column)
      }
      state.dropdownRef = { hide: vi.fn() }
      state.apply()
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange.mock.calls[0][0]).toHaveLength(15)
    })

    it('stays under the limit when 14 columns are selected', () => {
      const wrapper = mount(ColumnSelector, {
        props: { availableColumns: manyColumns, columnOrder: keys(14) },
      })
      const { maxSelectable } = wrapper.props()
      expect(maxSelectable <= wrapper.vm.$.setupState.selectedColumns.length).toBe(false)
    })

    it('reaches the limit at 15 selected columns', () => {
      const wrapper = mount(ColumnSelector, {
        props: { availableColumns: manyColumns, columnOrder: keys(15) },
      })
      const { maxSelectable } = wrapper.props()
      expect(maxSelectable <= wrapper.vm.$.setupState.selectedColumns.length).toBe(true)
    })

    it('respects an explicit maxSelectable override', () => {
      const wrapper = mount(ColumnSelector, {
        props: { availableColumns: manyColumns, columnOrder: keys(5), maxSelectable: 5 },
      })
      expect(wrapper.props('maxSelectable')).toBe(5)
    })
  })
})
