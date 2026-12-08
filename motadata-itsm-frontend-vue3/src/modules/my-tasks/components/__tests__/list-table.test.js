import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/table/resizable-table.vue', () => ({
  default: { name: 'ResizableTable', props: ['disabled'], template: '<div><slot /></div>' },
}))

import ListTable from '../list-table.vue'

const mockItems = [
  { id: 1, subject: 'Task A' },
  { id: 2, subject: 'Task B' },
]

const mockColumns = [
  { key: 'subject', name: 'Subject', class: 'text-ellipsis', width: '300px' },
  { key: 'statusId', name: 'Status', class: 'text-ellipsis', sortable: true },
]

const mountComp = (props = {}) =>
  shallowMount(ListTable, {
    props: {
      selectable: false,
      items: mockItems,
      resourceName: 'task',
      columns: mockColumns,
      toggleSelectItem: vi.fn(),
      selectedItemIds: [],
      toggleSelectAll: vi.fn(),
      ...props,
    },
  })

describe('ListTable (MyTasksListTable)', () => {
  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is MyTasksListTable', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('MyTasksListTable')
  })

  it('columnWidths starts as empty array', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.columnWidths).toEqual([])
  })

  it('shouldShowHeader is true when view=list and no selected items', () => {
    const wrapper = mountComp({ view: 'list', selectedItemIds: [] })
    expect(wrapper.vm.$.setupState.shouldShowHeader).toBe(true)
  })

  it('shouldShowHeader is false when items are selected', () => {
    const wrapper = mountComp({ selectedItemIds: [1] })
    expect(wrapper.vm.$.setupState.shouldShowHeader).toBe(false)
  })

  it('shouldShowHeader is false when view=split', () => {
    const wrapper = mountComp({ view: 'split', selectedItemIds: [] })
    expect(wrapper.vm.$.setupState.shouldShowHeader).toBe(false)
  })

  // ResizableTable must stay disabled until there are rows to measure.
  // Measuring an empty table freezes every column to the 80px floor and
  // never re-measures, which collapses columns on load (e.g. my-tasks list).
  const resizable = (wrapper) => wrapper.findComponent({ name: 'ResizableTable' })

  it('disables resizing when there are no items (empty/No Data)', () => {
    const wrapper = mountComp({ items: [], view: 'list', selectedItemIds: [] })
    expect(resizable(wrapper).props('disabled')).toBe(true)
  })

  it('enables resizing once items are present and header is shown', () => {
    const wrapper = mountComp({ items: mockItems, view: 'list', selectedItemIds: [] })
    expect(resizable(wrapper).props('disabled')).toBe(false)
  })

  it('keeps resizing disabled when header is hidden even if items exist', () => {
    const wrapper = mountComp({ items: mockItems, selectedItemIds: [1] })
    expect(resizable(wrapper).props('disabled')).toBe(true)
  })

  it('columnStyle returns width and minWidth', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.columnWidths = [200, 150]
    const style = wrapper.vm.$.setupState.columnStyle({ minWidth: '100px' }, 0)
    expect(style.width).toBe('200px')
  })

  it('columnStyle includes minWidth from column even when columnWidths is empty', () => {
    const wrapper = mountComp()
    const style = wrapper.vm.$.setupState.columnStyle({ minWidth: '100px' }, 0)
    expect(style).toMatchObject({ minWidth: '100px' })
  })

  it('onRowClick emits item-click in split view', async () => {
    const wrapper = mountComp({ view: 'split' })
    wrapper.vm.$.setupState.onRowClick({ id: 1 })
    expect(wrapper.emitted('item-click')).toBeTruthy()
    expect(wrapper.emitted('item-click')[0][0]).toEqual({ id: 1 })
  })

  it('onRowClick does not emit item-click in list view', () => {
    const wrapper = mountComp({ view: 'list' })
    wrapper.vm.$.setupState.onRowClick({ id: 1 })
    expect(wrapper.emitted('item-click')).toBeFalsy()
  })

  it('showNoData defaults to true', () => {
    const wrapper = mountComp()
    expect(wrapper.props('showNoData')).toBe(true)
  })

  it('hasActions defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hasActions')).toBe(false)
  })

  it('accepts selectable prop', () => {
    const wrapper = mountComp({ selectable: true })
    expect(wrapper.props('selectable')).toBe(true)
  })
})
