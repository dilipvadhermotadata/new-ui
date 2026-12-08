import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    props: ['disabled', 'stickyHeaders', 'useScroll', 'minHeight'],
    emits: ['resize-done'],
    template: '<div class="resizable-table"><slot /></div>',
  },
}))

import ListTable from '../list-table.vue'

const columns = [
  { key: 'subject', name: 'Subject', sortable: true },
  { key: 'status', name: 'Status', sortable: false },
  { key: 'priority', name: 'Priority', sortable: true, width: '100px' },
]

const defaultProps = {
  selectable: false,
  items: [
    { id: 1, subject: 'Item 1', type: 'request' },
    { id: 2, subject: 'Item 2', type: 'request' },
  ],
  resourceName: 'request',
  columns,
  toggleSelectItem: vi.fn(),
  selectedItemIds: [],
  toggleSelectAll: vi.fn(),
}

const mountComp = (props = {}) =>
  mount(ListTable, {
    props: { ...defaultProps, ...props },
  })

describe('ListTable', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders table element', () => {
    const wrapper = mountComp()
    expect(wrapper.find('table').exists()).toBe(true)
  })

  it('shouldShowHeader is true when view is list and no selected items', () => {
    const wrapper = mountComp({ view: 'list', selectedItemIds: [] })
    const state = wrapper.vm.$.setupState
    expect(state.shouldShowHeader).toBe(true)
  })

  it('shouldShowHeader is false when items are selected', () => {
    const wrapper = mountComp({ selectedItemIds: [1] })
    const state = wrapper.vm.$.setupState
    expect(state.shouldShowHeader).toBe(false)
  })

  it('shouldShowHeader is false when view is split', () => {
    const wrapper = mountComp({ view: 'split', selectedItemIds: [] })
    const state = wrapper.vm.$.setupState
    expect(state.shouldShowHeader).toBe(false)
  })

  it('columnStyle returns width from columnWidths', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.columnWidths = [200, 100, 150]
    const style = state.columnStyle(columns[0], 0)
    expect(style.width).toBe('200px')
  })

  it('columnStyle falls back to column.width when no columnWidths set', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const style = state.columnStyle(columns[2], 2)
    expect(style.width).toBe('100px')
  })

  it('columnStyle falls back to 150px when no columnWidths, column.width, or column.minWidth', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const style = state.columnStyle(columns[0], 0)
    expect(style.width).toBe('150px')
  })

  it('columnStyle falls back to column.minWidth when no columnWidths or column.width', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const col = { key: 'test', name: 'Test', minWidth: '80px' }
    const style = state.columnStyle(col, 0)
    expect(style.width).toBe('80px')
  })

  it('columnStyle honors a resized width of 0px instead of falling back to column.width', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.columnWidths = [0, 0, 0]
    const style = state.columnStyle(columns[2], 2)
    expect(style.width).toBe('0px')
  })

  it('columnStyle includes minWidth when column has it', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const col = { key: 'test', name: 'Test', minWidth: '50px' }
    const style = state.columnStyle(col, 0)
    expect(style.minWidth).toBe('50px')
  })

  it('onRowClick emits item-click when view is split', () => {
    const wrapper = mountComp({ view: 'split' })
    const state = wrapper.vm.$.setupState
    state.onRowClick({ id: 1 })
    expect(wrapper.emitted('item-click')).toBeTruthy()
    expect(wrapper.emitted('item-click')[0][0]).toMatchObject({ id: 1 })
  })

  it('onRowClick does not emit when view is list', () => {
    const wrapper = mountComp({ view: 'list' })
    const state = wrapper.vm.$.setupState
    state.onRowClick({ id: 1 })
    expect(wrapper.emitted('item-click')).toBeUndefined()
  })

  it('isTextTruncated returns true when scrollWidth > clientWidth', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const el = { scrollWidth: 100, clientWidth: 80 }
    expect(state.isTextTruncated(el)).toBe(true)
  })

  it('isTextTruncated returns false when not truncated', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const el = { scrollWidth: 50, clientWidth: 80 }
    expect(state.isTextTruncated(el)).toBe(false)
  })

  it('isTextTruncated returns false for null element', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isTextTruncated(null)).toBeFalsy()
  })

  it('addTooltipIfTruncated adds title when text truncated', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const el = { scrollWidth: 100, clientWidth: 80, title: '', textContent: '  Long Text  ' }
    state.addTooltipIfTruncated(el)
    expect(el.title).toBe('Long Text')
  })

  it('addTooltipIfTruncated does not override existing title', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const el = { scrollWidth: 100, clientWidth: 80, title: 'existing', textContent: 'New Text' }
    state.addTooltipIfTruncated(el)
    expect(el.title).toBe('existing')
  })

  it('columnWidths initializes as empty array', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.columnWidths).toHaveLength(0)
  })
})
