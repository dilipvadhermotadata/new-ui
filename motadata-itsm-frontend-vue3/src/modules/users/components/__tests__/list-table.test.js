import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import ListTable from '../list-table.vue'

describe('ListTable', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(ListTable, {
      props: {
        selectable: true,
        items: [],
        resourceName: 'User',
        columns: [{ key: 'name', name: 'Name', width: '200px' }],
        toggleSelectItem: vi.fn(),
        selectedItemIds: [],
        toggleSelectAll: vi.fn(),
        ...props,
      },
      global: {
        stubs: {
          ResizableTable: { template: '<div><slot /><slot name="body" /></div>' },
          FlotoNoData: { template: '<div class="no-data" />' },
          MCheckbox: { template: '<input type="checkbox" />' },
          MIcon: { template: '<span />' },
        },
      },
    })
  }

  beforeEach(() => {
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders table header when view is list and no selected items', () => {
    wrapper = createWrapper({ view: 'list', selectedItemIds: [] })
    expect(wrapper.vm.shouldShowHeader).toBe(true)
  })

  it('hides header when there are selected items', () => {
    wrapper = createWrapper({ selectedItemIds: [1, 2] })
    expect(wrapper.vm.shouldShowHeader).toBe(false)
  })

  it('hides header when view is not list', () => {
    wrapper = createWrapper({ view: 'split', selectedItemIds: [] })
    expect(wrapper.vm.shouldShowHeader).toBe(false)
  })

  it('renders FlotoNoData when items are empty and showNoData is true', () => {
    wrapper = createWrapper({ items: [], showNoData: true })
    expect(wrapper.find('.no-data').exists()).toBe(true)
  })

  it('does not render FlotoNoData when items exist', () => {
    wrapper = createWrapper({ items: [{ id: 1 }], showNoData: true })
    expect(wrapper.find('.no-data').exists()).toBe(false)
  })

  it('does not render FlotoNoData when showNoData is false', () => {
    wrapper = createWrapper({ items: [], showNoData: false })
    expect(wrapper.find('.no-data').exists()).toBe(false)
  })

  it('renders status column header when hasStatus is true', () => {
    wrapper = createWrapper({ hasStatus: true, selectedItemIds: [], view: 'list' })
    const html = wrapper.html()
    expect(html).toContain('status')
  })

  it('renders action column header when hasActions is true', () => {
    wrapper = createWrapper({ hasActions: true, selectedItemIds: [], view: 'list' })
    const html = wrapper.html()
    expect(html).toContain('action')
  })

  it('emits item-click when onRowClick is called in split view', () => {
    wrapper = createWrapper({ view: 'split' })
    const item = { id: 1, name: 'Test' }
    wrapper.vm.onRowClick(item)
    expect(wrapper.emitted('item-click')).toBeTruthy()
    expect(wrapper.emitted('item-click')[0]).toEqual([item])
  })

  it('does not emit item-click in list view', () => {
    wrapper = createWrapper({ view: 'list' })
    const item = { id: 1, name: 'Test' }
    wrapper.vm.onRowClick(item)
    expect(wrapper.emitted('item-click')).toBeFalsy()
  })

  it('columnStyle returns minWidth from column', () => {
    wrapper = createWrapper({
      columns: [{ key: 'name', name: 'Name', minWidth: '100px' }],
    })
    wrapper.vm.columnWidths = []
    const style = wrapper.vm.columnStyle({ key: 'name', minWidth: '100px' }, 0)
    expect(style.minWidth).toBe('100px')
  })
})
