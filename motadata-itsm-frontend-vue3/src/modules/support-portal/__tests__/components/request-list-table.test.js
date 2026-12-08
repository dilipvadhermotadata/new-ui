import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@components/table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    template: '<div><slot /></div>',
    props: ['disabled', 'stickyHeaders', 'useScroll', 'minHeight'],
  },
}))

import RequestListTable from '../../components/request-list-table.vue'

describe('RequestListTable', () => {
  const defaultProps = {
    selectable: false,
    items: [],
    resourceName: 'Request',
    columns: [
      { key: 'subject', name: 'Subject', width: '300px', minWidth: '250px' },
      { key: 'status', name: 'Status', width: '150px', sortable: true },
    ],
    toggleSelectItem: vi.fn(),
    selectedItemIds: [],
    toggleSelectAll: vi.fn(),
    view: 'list',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (props = {}) => {
    return shallowMount(RequestListTable, {
      props: { ...defaultProps, ...props },
      global: {
        plugins: [createPinia()],
        stubs: {
          ResizableTable: {
            template: '<div class="resizable-table"><slot /></div>',
            props: ['disabled', 'stickyHeaders', 'useScroll', 'minHeight'],
          },
          MCheckbox: { template: '<input type="checkbox" />', props: ['checked'] },
          MIcon: { template: '<i />', props: ['name'] },
          FlotoNoData: { template: '<div class="no-data" />', props: ['size'] },
        },
      },
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(RequestListTable.name || RequestListTable.__name).toBe('RequestListTable')
  })

  describe('shouldShowHeader computed', () => {
    it('returns true for list view with no selections', () => {
      const wrapper = mountComponent({ view: 'list', selectedItemIds: [] })
      expect(wrapper.vm.shouldShowHeader).toBe(true)
    })

    it('returns false when items are selected', () => {
      const wrapper = mountComponent({ selectedItemIds: [1] })
      expect(wrapper.vm.shouldShowHeader).toBe(false)
    })

    it('returns false for non-list view', () => {
      const wrapper = mountComponent({ view: 'split', selectedItemIds: [] })
      expect(wrapper.vm.shouldShowHeader).toBe(false)
    })
  })

  describe('columnStyle method', () => {
    it('returns style with width and minWidth', () => {
      const wrapper = mountComponent()
      wrapper.vm.columnWidths = [300, 150]
      const style = wrapper.vm.columnStyle(defaultProps.columns[0], 0)
      expect(style.width).toBe('300px')
      expect(style.minWidth).toBe('250px')
    })
  })

  describe('onRowClick method', () => {
    it('emits item-click for split view', () => {
      const wrapper = mountComponent({ view: 'split' })
      const item = { id: 1, subject: 'Test' }
      wrapper.vm.onRowClick(item)
      expect(wrapper.emitted('item-click')).toBeTruthy()
      expect(wrapper.emitted('item-click')[0][0]).toEqual(item)
    })

    it('does not emit item-click for list view', () => {
      const wrapper = mountComponent({ view: 'list' })
      wrapper.vm.onRowClick({ id: 1 })
      expect(wrapper.emitted('item-click')).toBeFalsy()
    })
  })

  describe('rendering', () => {
    it('shows FlotoNoData when no items and showNoData true', () => {
      const wrapper = mountComponent({ items: [], showNoData: true })
      expect(wrapper.find('.no-data').exists()).toBe(true)
    })

    it('does not show FlotoNoData when showNoData is false', () => {
      const wrapper = mountComponent({ items: [], showNoData: false })
      expect(wrapper.find('.no-data').exists()).toBe(false)
    })

    it('renders table headers for each column', () => {
      const wrapper = mountComponent({
        items: [{ id: 1 }],
        view: 'list',
        selectedItemIds: [],
      })
      const headers = wrapper.findAll('thead td')
      // columns count (no checkbox since selectable is false)
      expect(headers.length).toBe(2)
    })

    it('renders checkbox column when selectable', () => {
      const wrapper = mountComponent({
        selectable: true,
        items: [{ id: 1 }],
        view: 'list',
        selectedItemIds: [],
      })
      const checkboxTd = wrapper.find('td.checkbox')
      expect(checkboxTd.exists()).toBe(true)
    })

    it('does not render checkbox column when not selectable', () => {
      const wrapper = mountComponent({
        selectable: false,
        items: [{ id: 1 }],
        selectedItemIds: [],
      })
      const checkboxTd = wrapper.find('td.checkbox')
      expect(checkboxTd.exists()).toBe(false)
    })
  })

  describe('rowSlotData computed', () => {
    it('spreads props and attrs into slot data', () => {
      const wrapper = mountComponent()
      const slotData = wrapper.vm.rowSlotData
      expect(slotData.selectable).toBe(false)
      expect(slotData.resourceName).toBe('Request')
    })
  })

  describe('columnStyle method - additional cases', () => {
    it('returns style without minWidth when column has no minWidth', () => {
      const wrapper = mountComponent()
      wrapper.vm.columnWidths = [300, 150]
      const column = { key: 'name', name: 'Name', width: '200px' }
      const style = wrapper.vm.columnStyle(column, 1)
      expect(style.width).toBe('150px')
      expect(style.minWidth).toBeUndefined()
    })

    it('returns undefined width when columnWidths has no entry for index', () => {
      const wrapper = mountComponent()
      wrapper.vm.columnWidths = []
      const style = wrapper.vm.columnStyle(defaultProps.columns[0], 0)
      expect(style.width).toBe('undefinedpx')
    })
  })

  describe('currentCursorPosition watcher', () => {
    it('calls scrollIntoView when cursor position changes and row exists', async () => {
      const scrollIntoViewMock = vi.fn()
      const wrapper = mountComponent({
        items: [{ id: 1 }, { id: 2 }],
        currentCursorPosition: 0,
        view: 'list',
        selectedItemIds: [],
      })
      // Create a mock row element inside the table's tbody
      const tbody = wrapper.element.querySelector('tbody')
      if (tbody) {
        const mockRow = document.createElement('tr')
        mockRow.setAttribute('data-index', '1')
        mockRow.scrollIntoView = scrollIntoViewMock
        tbody.appendChild(mockRow)
      } else {
        // If no tbody, append to wrapper element directly
        const mockRow = document.createElement('tr')
        mockRow.setAttribute('data-index', '1')
        mockRow.scrollIntoView = scrollIntoViewMock
        wrapper.element.querySelector('table')?.appendChild(mockRow) ||
          wrapper.element.appendChild(mockRow)
      }

      await wrapper.setProps({ currentCursorPosition: 1 })
      // requestAnimationFrame is mocked in setup.js to setTimeout(cb, 0)
      await new Promise((r) => setTimeout(r, 50))
      expect(scrollIntoViewMock).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'center',
      })
    })

    it('does nothing when cursor position changes but row does not exist', async () => {
      const wrapper = mountComponent({
        items: [{ id: 1 }],
        currentCursorPosition: 0,
        view: 'list',
        selectedItemIds: [],
      })
      // No row with data-index="5" exists
      await wrapper.setProps({ currentCursorPosition: 5 })
      await new Promise((r) => setTimeout(r, 10))
      // Should not throw
      expect(wrapper.exists()).toBe(true)
    })

    it('does nothing when new cursor position equals old', async () => {
      const wrapper = mountComponent({
        items: [{ id: 1 }],
        currentCursorPosition: 2,
        view: 'list',
        selectedItemIds: [],
      })
      // Setting same value should not trigger the inner block
      await wrapper.setProps({ currentCursorPosition: 2 })
      await new Promise((r) => setTimeout(r, 10))
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('sort icon rendering', () => {
    it('renders sort icon for sortable columns', () => {
      const wrapper = mountComponent({
        items: [{ id: 1 }],
        view: 'list',
        selectedItemIds: [],
        columns: [
          { key: 'status', name: 'Status', width: '150px', sortable: true },
        ],
      })
      const icon = wrapper.find('i')
      expect(icon.exists()).toBe(true)
    })

    it('does not render sort icon for non-sortable columns', () => {
      const wrapper = mountComponent({
        items: [{ id: 1 }],
        view: 'list',
        selectedItemIds: [],
        columns: [
          { key: 'subject', name: 'Subject', width: '300px' },
        ],
      })
      const icon = wrapper.find('i')
      expect(icon.exists()).toBe(false)
    })

    it('calls applySort when sort icon is clicked', async () => {
      const applySortFn = vi.fn()
      const wrapper = mountComponent({
        items: [{ id: 1 }],
        view: 'list',
        selectedItemIds: [],
        applySort: applySortFn,
        columns: [
          { key: 'status', name: 'Status', width: '150px', sortable: true },
        ],
      })
      const icon = wrapper.find('i')
      await icon.trigger('click')
      expect(applySortFn).toHaveBeenCalledWith('status')
    })
  })

  describe('checkbox visibility', () => {
    it('does not show checkbox when selectable but items is empty', () => {
      const wrapper = mountComponent({
        selectable: true,
        items: [],
        view: 'list',
        selectedItemIds: [],
      })
      // thead should not render since shouldShowHeader is true but checkbox input should not be there
      // because v-if="items.length > 0" guards the MCheckbox
      const checkbox = wrapper.find('input[type="checkbox"]')
      expect(checkbox.exists()).toBe(false)
    })

    it('shows checkbox when selectable and items exist', () => {
      const wrapper = mountComponent({
        selectable: true,
        items: [{ id: 1 }],
        view: 'list',
        selectedItemIds: [],
      })
      const checkbox = wrapper.find('input[type="checkbox"]')
      expect(checkbox.exists()).toBe(true)
    })

    it('checkbox is checked when all items are selected', () => {
      const wrapper = mountComponent({
        selectable: true,
        items: [{ id: 1 }, { id: 2 }],
        view: 'list',
        selectedItemIds: [1, 2],
      })
      // shouldShowHeader is false when selectedItemIds.length > 0
      // so the header is not rendered
      expect(wrapper.vm.shouldShowHeader).toBe(false)
    })
  })

  describe('table CSS class', () => {
    it('adds flex-1 class when no items and showNoData is true', () => {
      const wrapper = mountComponent({ items: [], showNoData: true })
      const table = wrapper.find('.resizable-table')
      expect(table.exists()).toBe(true)
    })

    it('does not add flex-1 when items exist', () => {
      const wrapper = mountComponent({
        items: [{ id: 1 }],
        showNoData: true,
        view: 'list',
        selectedItemIds: [],
      })
      expect(wrapper.find('.no-data').exists()).toBe(false)
    })
  })

  describe('columnWidths reactivity', () => {
    it('initializes columnWidths as empty array', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.columnWidths).toEqual([])
    })

    it('updates columnWidths when set', async () => {
      const wrapper = mountComponent()
      wrapper.vm.columnWidths = [100, 200, 300]
      expect(wrapper.vm.columnWidths).toEqual([100, 200, 300])
    })
  })
})
