import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    userPreferences: { value: { pageSize: 10 } },
  })),
}))

vi.mock('../table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    template: '<div><slot /></div>',
  },
}))

vi.mock('../sortable/sortable-list.vue', () => ({
  default: {
    name: 'SortableList',
    template: '<div><slot /></div>',
  },
}))

import BaseCrudContainer from '../_base-crud-container.vue'

// Create stubs that provide slot props so the component doesn't crash
const FlotoPaginatedListStub = {
  name: 'FlotoPaginatedList',
  template: '<div class="stub-FlotoPaginatedList"><slot v-bind="slotProps" /></div>',
  methods: {
    refresh() {},
    refreshCurrentPage() {},
    startLoading() {},
    remove() {},
    prepend() {},
    append() {},
  },
  computed: {
    slotProps() {
      return {
        loading: false,
        loadingMore: false,
        items: [],
        removeItem: () => {},
        appendItem: () => {},
        replaceItem: () => {},
        reset: () => {},
        prependItem: () => {},
        loadMoreItems: () => {},
        shouldRenderPagination: false,
        paginationMode: 'paging',
        nextPage: () => {},
        navigateToPage: () => {},
        previousPage: () => {},
        pageInfo: { total: 0, current: 1, pageSize: 10 },
        error: null,
        replaceAllItems: () => {},
        toggleSelectItem: () => {},
        toggleSelectAll: () => {},
        selectedItemIds: [],
        selectedItemFullDetails: [],
        currentPageSelectedItemIds: [],
        sortedColumn: null,
        applySort: () => {},
        changePageSize: () => {},
        currentCursorPosition: 0,
        currentOffset: 0,
      }
    },
  },
}

const FlotoCrudStub = {
  name: 'FlotoCrud',
  template: '<div class="stub-FlotoCrud"><slot v-bind="slotProps" /></div>',
  methods: {
    getCurrentActiveItem() {
      return null
    },
    resetActiveItem() {},
    showForm() {},
    editItem() {},
    markItemAsActive() {},
  },
  computed: {
    slotProps() {
      return {
        activateItem: () => {},
        editingItem: null,
        create: () => {},
        edit: () => {},
        submitForm: () => Promise.resolve(),
        remove: () => Promise.resolve(),
        hideForm: () => {},
        processing: false,
        activeItem: null,
        resetActiveItem: () => {},
        setProcessing: () => {},
        resetForm: () => {},
      }
    },
  },
}

describe('FlotoCrudContainer', () => {
  let wrapper
  const mockFetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })

  const factory = (props = {}, options = {}) => {
    return shallowMount(BaseCrudContainer, {
      props: {
        fetchFn: mockFetchFn,
        ...props,
      },
      global: {
        stubs: {
          FlotoPaginatedList: FlotoPaginatedListStub,
          FlotoCrud: FlotoCrudStub,
        },
      },
      ...options,
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Rendering ──
  describe('rendering', () => {
    it('renders without errors', () => {
      wrapper = factory()
      expect(wrapper.exists()).toBe(true)
    })

    it('has component name FlotoCrudContainer', () => {
      wrapper = factory()
      expect(wrapper.vm.$options.name).toBe('FlotoCrudContainer')
    })

    it('renders FlotoPaginatedList', () => {
      wrapper = factory()
      expect(wrapper.find('.stub-FlotoPaginatedList').exists()).toBe(true)
    })

    it('renders FlotoCrud', () => {
      wrapper = factory()
      expect(wrapper.find('.stub-FlotoCrud').exists()).toBe(true)
    })
  })

  // ── Props defaults ──
  describe('props defaults', () => {
    it('moduleName defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('moduleName')).toBeUndefined()
    })

    it('allowKeyboardNavigation defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('allowKeyboardNavigation')).toBe(false)
    })

    it('hideTableHeaders defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('hideTableHeaders')).toBe(false)
    })

    it('paging defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('paging')).toBe(true)
    })

    it('asTable defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('asTable')).toBe(false)
    })

    it('immediate defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('immediate')).toBe(true)
    })

    it('selectable defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('selectable')).toBe(false)
    })

    it('scrollable defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('scrollable')).toBe(false)
    })

    it('perPage defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('perPage')).toBeUndefined()
    })

    it('showNoData defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('showNoData')).toBe(true)
    })

    it('prependNewItem defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('prependNewItem')).toBe(false)
    })

    it('sortable defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('sortable')).toBe(false)
    })

    it('maxAllowedSelection defaults to 0', () => {
      wrapper = factory()
      expect(wrapper.props('maxAllowedSelection')).toBe(0)
    })

    it('defaultSelected defaults to empty array', () => {
      wrapper = factory()
      expect(wrapper.props('defaultSelected')).toEqual([])
    })

    it('defaultSelectedItemIds defaults to empty array', () => {
      wrapper = factory()
      expect(wrapper.props('defaultSelectedItemIds')).toEqual([])
    })

    it('selectedDisabled defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('selectedDisabled')).toBe(false)
    })

    it('page defaults to 1', () => {
      wrapper = factory()
      expect(wrapper.props('page')).toBe(1)
    })

    it('usePadding defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('usePadding')).toBe(true)
    })

    it('descendingSorting defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('descendingSorting')).toBe(false)
    })
  })

  // ── currentPageSize ──
  describe('currentPageSize', () => {
    it('uses perPage when provided', () => {
      wrapper = factory({ perPage: 50 })
      expect(wrapper.vm.currentPageSize).toBe(50)
    })

    it('falls back to userPreferences.pageSize when perPage not set', () => {
      wrapper = factory()
      expect(wrapper.vm.currentPageSize).toBe(10)
    })
  })

  // ── columnStyle ──
  describe('columnStyle', () => {
    it('picks width and minWidth from column', () => {
      wrapper = factory()
      const column = { width: '100px', minWidth: '50px', name: 'test', key: 'test' }
      const result = wrapper.vm.columnStyle(column)
      expect(result).toEqual({ width: '100px', minWidth: '50px' })
    })

    it('returns empty object for column without width/minWidth', () => {
      wrapper = factory()
      const result = wrapper.vm.columnStyle({ name: 'test', key: 'test' })
      expect(result).toEqual({})
    })
  })

  describe('tableMinWidth', () => {
    it('adds px widths and a 120px floor for every other column (Bug 48836)', () => {
      wrapper = factory({
        selectable: true,
        columns: [
          { name: 'Name', key: 'name' },
          { name: 'Type', key: 'type', width: '100px' },
          { name: 'Target', key: 'target', minWidth: '150px' },
          { name: 'Size', key: 'size', width: '10rem' },
          { name: 'Subject', key: 'subject', width: '40%' },
        ],
      })
      // checkbox 40 + name 120 + 100 + 150 + rem 120 + % 120
      expect(wrapper.vm.tableMinWidth).toBe('650px')
    })

    it('is undefined without columns', () => {
      wrapper = factory()
      expect(wrapper.vm.tableMinWidth).toBeUndefined()
    })
  })

  // ── isDisabled ──
  describe('isDisabled', () => {
    it('returns true when hideTableHeaders is true', () => {
      wrapper = factory({ hideTableHeaders: true })
      expect(wrapper.vm.isDisabled([])).toBe(true)
    })

    it('returns false when no selectedItemIds and no hideTableHeaders', () => {
      wrapper = factory()
      expect(wrapper.vm.isDisabled([])).toBe(false)
    })

    it('returns true when selectedItemIds has items and bulk-actions slot exists', () => {
      wrapper = factory(
        {},
        {
          slots: {
            'bulk-actions': '<div>Bulk</div>',
          },
        }
      )
      expect(wrapper.vm.isDisabled([1, 2])).toBe(true)
    })

    it('returns false when selectedItemIds but no bulk-actions slot', () => {
      wrapper = factory()
      expect(wrapper.vm.isDisabled([1, 2])).toBe(false)
    })
  })

  // ── handleItemsOrderChange ──
  describe('handleItemsOrderChange', () => {
    it('throws error when bulkUpdateFn is not defined', () => {
      wrapper = factory()
      expect(() =>
        wrapper.vm.handleItemsOrderChange(
          { items: [{ id: 1 }], updatedItems: [] },
          [{ id: 1 }],
          vi.fn()
        )
      ).toThrow('Bulk Update function is not defined')
    })
  })

  // ── handleFormSubmit ──
  describe('handleFormSubmit', () => {
    it('calls submitFn and resultActionFn on success', async () => {
      wrapper = factory()
      const submitFn = vi.fn().mockResolvedValue({ id: 1 })
      const hideForm = vi.fn()
      const resultActionFn = vi.fn()
      await wrapper.vm.handleFormSubmit(submitFn, { name: 'test' }, hideForm, resultActionFn)
      expect(submitFn).toHaveBeenCalledWith({ name: 'test' })
      expect(hideForm).toHaveBeenCalled()
      expect(resultActionFn).toHaveBeenCalledWith({ id: 1 })
    })

    it('emits submitted event on success', async () => {
      wrapper = factory()
      const submitFn = vi.fn().mockResolvedValue({ id: 1 })
      await wrapper.vm.handleFormSubmit(submitFn, { name: 'test' }, vi.fn(), vi.fn())
      expect(wrapper.emitted('submitted')).toBeTruthy()
      expect(wrapper.emitted('submitted')[0]).toEqual([{ id: 1 }])
    })

    it('does not call resultActionFn when response is falsy', async () => {
      wrapper = factory()
      const submitFn = vi.fn().mockResolvedValue(null)
      const resultActionFn = vi.fn()
      await wrapper.vm.handleFormSubmit(submitFn, {}, vi.fn(), resultActionFn)
      expect(resultActionFn).not.toHaveBeenCalled()
    })
  })

  // ── getSubmitEditingItemFormHandler ──
  describe('getSubmitEditingItemFormHandler', () => {
    it('returns a function', () => {
      wrapper = factory()
      const handler = wrapper.vm.getSubmitEditingItemFormHandler(
        vi.fn(),
        null,
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
      expect(typeof handler).toBe('function')
    })
  })

  // ── getResetFormHandler ──
  describe('getResetFormHandler', () => {
    it('returns a function', () => {
      wrapper = factory()
      const handler = wrapper.vm.getResetFormHandler(vi.fn(), { id: 1 })
      expect(typeof handler).toBe('function')
    })

    it('calls resetFormFn with payload', () => {
      wrapper = factory()
      const resetFormFn = vi.fn()
      const handler = wrapper.vm.getResetFormHandler(resetFormFn, { id: 1 })
      handler({ id: 2 })
      expect(resetFormFn).toHaveBeenCalledWith({ id: 2 })
    })

    it('falls back to editingItem when no payload', () => {
      wrapper = factory()
      const resetFormFn = vi.fn()
      const handler = wrapper.vm.getResetFormHandler(resetFormFn, { id: 1 })
      handler()
      expect(resetFormFn).toHaveBeenCalledWith({ id: 1 })
    })
  })

  // ── handleNewItemsReceived ──
  describe('handleNewItemsReceived', () => {
    it('emits items-received', () => {
      wrapper = factory()
      wrapper.vm.handleNewItemsReceived([{ id: 1 }])
      expect(wrapper.emitted('items-received')).toBeTruthy()
      expect(wrapper.emitted('items-received')[0]).toEqual([[{ id: 1 }]])
    })
  })

  // ── Exposed methods ──
  describe('exposed methods', () => {
    it('exposes refresh', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.refresh).toBe('function')
    })

    it('exposes refreshCurrentPage', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.refreshCurrentPage).toBe('function')
    })

    it('exposes startLoading', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.startLoading).toBe('function')
    })

    it('exposes showCreateForm', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.showCreateForm).toBe('function')
    })

    it('exposes editItem', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.editItem).toBe('function')
    })

    it('exposes setActiveItem', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.setActiveItem).toBe('function')
    })

    it('exposes deleteItem', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.deleteItem).toBe('function')
    })

    it('exposes addItem', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.addItem).toBe('function')
    })

    it('exposes items', () => {
      wrapper = factory()
      expect(wrapper.vm.items).toBeDefined()
    })
  })

  // ── handleItemsOrderChange (success path) ──
  describe('handleItemsOrderChange with bulkUpdateFn', () => {
    it('calls bulkUpdateFn with updated items', () => {
      const bulkUpdateFn = vi.fn().mockResolvedValue()
      const replaceAll = vi.fn()
      wrapper = factory({ bulkUpdateFn })
      const event = {
        items: [{ id: 1 }, { id: 2 }],
        updatedItems: [{ id: 2 }],
      }
      wrapper.vm.handleItemsOrderChange(event, [{ id: 1 }, { id: 2 }], replaceAll)
      expect(bulkUpdateFn).toHaveBeenCalled()
      expect(replaceAll).toHaveBeenCalled()
    })

    it('reverses items when descendingSorting is true', () => {
      const bulkUpdateFn = vi.fn().mockResolvedValue()
      wrapper = factory({ bulkUpdateFn, descendingSorting: true })
      const event = {
        items: [{ id: 1 }, { id: 2 }],
        updatedItems: [{ id: 2 }],
      }
      wrapper.vm.handleItemsOrderChange(event, [{ id: 1 }, { id: 2 }], vi.fn())
      expect(bulkUpdateFn).toHaveBeenCalled()
    })

    it('reverts replaceAll if bulkUpdateFn rejects', async () => {
      const bulkUpdateFn = vi.fn().mockRejectedValue(new Error('fail'))
      const replaceAll = vi.fn()
      wrapper = factory({ bulkUpdateFn })
      const event = {
        items: [{ id: 1 }],
        updatedItems: [{ id: 1 }],
      }
      wrapper.vm.handleItemsOrderChange(event, [{ id: 1 }], replaceAll)
      await new Promise((r) => setTimeout(r, 10))
      expect(replaceAll).toHaveBeenCalledTimes(2)
    })
  })

  // ── getSubmitEditingItemFormHandler call flows ──
  describe('getSubmitEditingItemFormHandler invocations', () => {
    it('uses replaceItem when editingItem has id', async () => {
      wrapper = factory()
      const submitFn = vi.fn().mockResolvedValue({ id: 1 })
      const hideForm = vi.fn()
      const replaceItem = vi.fn()
      const prependItem = vi.fn()
      const appendItem = vi.fn()
      const handler = wrapper.vm.getSubmitEditingItemFormHandler(
        submitFn,
        { id: 1 },
        hideForm,
        replaceItem,
        prependItem,
        appendItem
      )
      await handler({ id: 1, name: 'x' })
      expect(replaceItem).toHaveBeenCalled()
    })

    it('uses appendItem when no editingItem and not prepend', async () => {
      wrapper = factory()
      const submitFn = vi.fn().mockResolvedValue({ id: 1 })
      const hideForm = vi.fn()
      const replaceItem = vi.fn()
      const prependItem = vi.fn()
      const appendItem = vi.fn()
      const handler = wrapper.vm.getSubmitEditingItemFormHandler(
        submitFn,
        null,
        hideForm,
        replaceItem,
        prependItem,
        appendItem
      )
      await handler({ name: 'x' })
      expect(appendItem).toHaveBeenCalled()
    })

    it('uses prependItem when prependNewItem is true and no editingItem', async () => {
      wrapper = factory({ prependNewItem: true })
      const submitFn = vi.fn().mockResolvedValue({ id: 1 })
      const hideForm = vi.fn()
      const replaceItem = vi.fn()
      const prependItem = vi.fn()
      const appendItem = vi.fn()
      const handler = wrapper.vm.getSubmitEditingItemFormHandler(
        submitFn,
        null,
        hideForm,
        replaceItem,
        prependItem,
        appendItem
      )
      await handler({ name: 'x' })
      expect(prependItem).toHaveBeenCalled()
    })
  })

  // ── handleNewItemsReceived edge cases ──
  describe('handleNewItemsReceived edge cases', () => {
    it('does not throw when crud ref returns no active item', () => {
      wrapper = factory()
      wrapper.vm.crud = { getCurrentActiveItem: () => null, resetActiveItem: vi.fn() }
      wrapper.vm.handleNewItemsReceived([{ id: 1 }])
      expect(wrapper.emitted('items-received')).toBeTruthy()
    })

    it('resets active item when not found in new items', () => {
      wrapper = factory()
      const resetActiveItem = vi.fn()
      wrapper.vm.crud = {
        getCurrentActiveItem: () => ({ id: 99 }),
        resetActiveItem,
      }
      wrapper.vm.handleNewItemsReceived([{ id: 1 }, { id: 2 }])
      expect(resetActiveItem).toHaveBeenCalled()
    })

    it('keeps active item when present in new items', () => {
      wrapper = factory()
      const resetActiveItem = vi.fn()
      wrapper.vm.crud = {
        getCurrentActiveItem: () => ({ id: 1 }),
        resetActiveItem,
      }
      wrapper.vm.handleNewItemsReceived([{ id: 1 }, { id: 2 }])
      expect(resetActiveItem).not.toHaveBeenCalled()
    })
  })

  // ── currentItems ──
  describe('currentItems and items computed', () => {
    it('items computed reflects currentItems', () => {
      wrapper = factory()
      expect(Array.isArray(wrapper.vm.items)).toBe(true)
    })
  })

  // ── Exposed methods that call inner refs ──
  describe('exposed methods invoke inner refs', () => {
    it('refresh calls list.refresh', () => {
      wrapper = factory()
      const refreshSpy = vi.fn()
      wrapper.vm.list = { refresh: refreshSpy }
      wrapper.vm.refresh()
      expect(refreshSpy).toHaveBeenCalled()
    })

    it('refreshCurrentPage calls list.refreshCurrentPage', () => {
      wrapper = factory()
      const fn = vi.fn()
      wrapper.vm.list = { refreshCurrentPage: fn }
      wrapper.vm.refreshCurrentPage()
      expect(fn).toHaveBeenCalled()
    })

    it('startLoading calls list.startLoading', () => {
      wrapper = factory()
      const fn = vi.fn()
      wrapper.vm.list = { startLoading: fn }
      wrapper.vm.startLoading()
      expect(fn).toHaveBeenCalled()
    })

    it('showCreateForm calls crud.showForm', () => {
      wrapper = factory()
      const fn = vi.fn()
      wrapper.vm.crud = { showForm: fn }
      wrapper.vm.showCreateForm({ x: 1 })
      expect(fn).toHaveBeenCalledWith({ x: 1 })
    })

    it('editItem calls crud.editItem', () => {
      wrapper = factory()
      const fn = vi.fn()
      wrapper.vm.crud = { editItem: fn }
      wrapper.vm.editItem({ id: 1 })
      expect(fn).toHaveBeenCalledWith({ id: 1 })
    })

    it('setActiveItem calls crud.markItemAsActive', () => {
      wrapper = factory()
      const fn = vi.fn()
      wrapper.vm.crud = { markItemAsActive: fn }
      wrapper.vm.setActiveItem({ id: 1 })
      expect(fn).toHaveBeenCalledWith({ id: 1 })
    })

    it('deleteItem calls list.remove', () => {
      wrapper = factory()
      const fn = vi.fn()
      wrapper.vm.list = { remove: fn }
      wrapper.vm.deleteItem({ id: 1 })
      expect(fn).toHaveBeenCalledWith({ id: 1 })
    })

    it('addItem appends by default', () => {
      wrapper = factory()
      const append = vi.fn()
      const prepend = vi.fn()
      wrapper.vm.list = { append, prepend }
      wrapper.vm.addItem({ id: 1 })
      expect(append).toHaveBeenCalledWith({ id: 1 })
    })

    it('addItem prepends when prepend=true', () => {
      wrapper = factory()
      const append = vi.fn()
      const prepend = vi.fn()
      wrapper.vm.list = { append, prepend }
      wrapper.vm.addItem({ id: 1 }, true)
      expect(prepend).toHaveBeenCalledWith({ id: 1 })
    })
  })

  // ── handleFormSubmit edge cases ──
  describe('handleFormSubmit edge cases', () => {
    it('handles submitFn throwing', async () => {
      wrapper = factory()
      const submitFn = vi.fn().mockRejectedValue(new Error('fail'))
      await expect(wrapper.vm.handleFormSubmit(submitFn, {}, vi.fn(), vi.fn())).rejects.toThrow(
        'fail'
      )
    })
  })

  // ── handlePageChange ──
  describe('handlePageChange', () => {
    it('does not throw when scrollable but no internalScrollView', () => {
      wrapper = factory({ scrollable: true })
      expect(() => wrapper.vm.handlePageChange?.()).not.toThrow()
    })

    it('does not throw when not scrollable', () => {
      wrapper = factory()
      expect(() => wrapper.vm.handlePageChange?.()).not.toThrow()
    })
  })

  // ── Render with slots to push template coverage ──
  describe('render-time slots', () => {
    it('renders with add-controls and form slots', () => {
      const w = shallowMount(BaseCrudContainer, {
        props: { fetchFn: mockFetchFn },
        slots: {
          'add-controls': '<div class="add-controls" />',
          form: '<div class="form-slot" />',
          'after-list': '<div class="after-list" />',
          loading: '<div class="loading-slot" />',
        },
        global: {
          stubs: { FlotoPaginatedList: FlotoPaginatedListStub, FlotoCrud: FlotoCrudStub },
        },
      })
      expect(w.exists()).toBe(true)
    })

    it('renders with pagination MButton and MPagination using paginated stub', () => {
      const PaginatedStub = {
        name: 'FlotoPaginatedList',
        template: '<div><slot v-bind="slotProps" /></div>',
        computed: {
          slotProps() {
            return {
              loading: false,
              loadingMore: true,
              items: [{ id: 1 }],
              removeItem: () => {},
              appendItem: () => {},
              replaceItem: () => {},
              reset: () => {},
              prependItem: () => {},
              loadMoreItems: () => {},
              shouldRenderPagination: true,
              paginationMode: 'paging',
              nextPage: () => {},
              navigateToPage: () => {},
              previousPage: () => {},
              pageInfo: { total: 100, current: 1, pageSize: 10 },
              error: null,
              replaceAllItems: () => {},
              toggleSelectItem: () => {},
              toggleSelectAll: () => {},
              selectedItemIds: [],
              selectedItemFullDetails: [],
              currentPageSelectedItemIds: [],
              sortedColumn: null,
              applySort: () => {},
              changePageSize: () => {},
              currentCursorPosition: 0,
              currentOffset: 0,
            }
          },
        },
      }
      const w = shallowMount(BaseCrudContainer, {
        props: { fetchFn: mockFetchFn },
        global: {
          stubs: { FlotoPaginatedList: PaginatedStub, FlotoCrud: FlotoCrudStub },
        },
      })
      expect(w.exists()).toBe(true)
    })

    it('renders with loadmore pagination mode', () => {
      const PaginatedStub = {
        name: 'FlotoPaginatedList',
        template: '<div><slot v-bind="slotProps" /></div>',
        computed: {
          slotProps() {
            return {
              loading: true,
              loadingMore: true,
              items: [],
              removeItem: () => {},
              appendItem: () => {},
              replaceItem: () => {},
              reset: () => {},
              prependItem: () => {},
              loadMoreItems: () => {},
              shouldRenderPagination: true,
              paginationMode: 'loadmore',
              nextPage: () => {},
              navigateToPage: () => {},
              previousPage: () => {},
              pageInfo: { total: 100, current: 1, pageSize: 10 },
              error: null,
              replaceAllItems: () => {},
              toggleSelectItem: () => {},
              toggleSelectAll: () => {},
              selectedItemIds: [],
              selectedItemFullDetails: [],
              currentPageSelectedItemIds: [],
              sortedColumn: null,
              applySort: () => {},
              changePageSize: () => {},
              currentCursorPosition: 0,
              currentOffset: 0,
            }
          },
        },
      }
      const w = shallowMount(BaseCrudContainer, {
        props: { fetchFn: mockFetchFn, usePadding: true, scrollable: true },
        global: {
          stubs: { FlotoPaginatedList: PaginatedStub, FlotoCrud: FlotoCrudStub },
        },
      })
      expect(w.exists()).toBe(true)
    })
  })
})

describe('FlotoCrudContainer — bulk actions stay on the current page (TFS-43166)', () => {
  const refreshSpy = vi.fn()
  const refreshCurrentPageSpy = vi.fn()

  // Bulk-actions slot only renders when something is selected, so this stub
  // reports a selection and a matching item.
  const SelectedListStub = {
    ...FlotoPaginatedListStub,
    methods: {
      refresh: refreshSpy,
      refreshCurrentPage: refreshCurrentPageSpy,
      startLoading() {},
      remove() {},
      prepend() {},
      append() {},
    },
    computed: {
      slotProps() {
        return {
          ...FlotoPaginatedListStub.computed.slotProps.call(this),
          items: [{ id: 1 }],
          selectedItemIds: [1],
          currentPageSelectedItemIds: [1],
          reset: refreshSpy,
          refreshCurrentPage: refreshCurrentPageSpy,
        }
      },
    },
  }

  let capturedBulkSlotProps

  const mountWithBulkActions = () => {
    capturedBulkSlotProps = null
    return shallowMount(BaseCrudContainer, {
      props: { fetchFn: vi.fn().mockResolvedValue({ items: [], total: 0 }) },
      slots: {
        'bulk-actions': (slotProps) => {
          capturedBulkSlotProps = slotProps
          return null
        },
      },
      global: {
        stubs: { FlotoPaginatedList: SelectedListStub, FlotoCrud: FlotoCrudStub },
      },
    })
  }

  beforeEach(() => {
    refreshSpy.mockClear()
    refreshCurrentPageSpy.mockClear()
  })

  it('exposes a refreshList to the bulk-actions slot', () => {
    mountWithBulkActions()

    expect(typeof capturedBulkSlotProps?.refreshList).toBe('function')
  })

  it('the bulk-actions refreshList refreshes the CURRENT page, not the stored one', () => {
    mountWithBulkActions()

    // BulkActions components call props.refreshList() after each action.
    capturedBulkSlotProps.refreshList()

    // The bug: this used to call refresh(), which re-reads the `page` prop and
    // jumped back to the page restored at setup (e.g. acting on 410 → 411).
    expect(refreshCurrentPageSpy).toHaveBeenCalledTimes(1)
    expect(refreshSpy).not.toHaveBeenCalled()
  })
})

describe('FlotoCrudContainer — scroll-suppress-x passthrough (TFS-49011)', () => {
  const ScrollViewStub = {
    name: 'FlotoScrollView',
    props: { showDuration: Number, suppressX: Boolean },
    template: '<div class="stub-scroll"><slot /></div>',
  }
  const passthrough = (name) => ({ name, template: '<div><slot /></div>' })

  const mountScrollable = (attrs = {}) =>
    shallowMount(BaseCrudContainer, {
      props: { fetchFn: vi.fn().mockResolvedValue({ items: [], total: 0 }), scrollable: true },
      attrs,
      global: {
        stubs: {
          FlotoPaginatedList: FlotoPaginatedListStub,
          FlotoCrud: FlotoCrudStub,
          FlotoScrollView: ScrollViewStub,
          FlotoFixedView: passthrough('FlotoFixedView'),
          FlotoContentLoader: passthrough('FlotoContentLoader'),
          MRow: passthrough('MRow'),
          MCol: passthrough('MCol'),
        },
      },
    })

  it('suppresses horizontal scroll when the bare attribute is set', () => {
    const w = mountScrollable({ 'scroll-suppress-x': '' })
    expect(w.findComponent(ScrollViewStub).props('suppressX')).toBe(true)
  })

  it('keeps horizontal scroll when the attribute is absent', () => {
    const w = mountScrollable()
    expect(w.findComponent(ScrollViewStub).props('suppressX')).toBeFalsy()
  })
})
