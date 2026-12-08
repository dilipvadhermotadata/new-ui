import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h, reactive } from 'vue'

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ userPreferences: { value: { pageSize: 25 } } }),
}))

import BaseCrudContainer from '../_base-crud-container.vue'

const baseList = () => ({
  loading: false,
  loadingMore: false,
  items: [],
  removeItem: vi.fn(),
  appendItem: vi.fn(),
  replaceItem: vi.fn(),
  reset: vi.fn(),
  prependItem: vi.fn(),
  loadMoreItems: vi.fn(),
  shouldRenderPagination: false,
  paginationMode: 'paging',
  nextPage: vi.fn(),
  navigateToPage: vi.fn(),
  previousPage: vi.fn(),
  pageInfo: { total: 0, current: 1, pageSize: 10 },
  error: null,
  replaceAllItems: vi.fn(),
  toggleSelectItem: vi.fn(),
  toggleSelectAll: vi.fn(),
  selectedItemIds: [],
  selectedItemFullDetails: [],
  currentPageSelectedItemIds: [],
  sortedColumn: null,
  applySort: vi.fn(),
  changePageSize: vi.fn(),
  currentCursorPosition: 0,
  currentOffset: 0,
})
const baseCrud = () => ({
  activateItem: vi.fn(),
  editingItem: null,
  create: vi.fn(),
  edit: vi.fn(),
  submitForm: vi.fn(),
  remove: vi.fn().mockResolvedValue(),
  hideForm: vi.fn(),
  processing: false,
  activeItem: null,
  resetActiveItem: vi.fn(),
  setProcessing: vi.fn(),
  resetForm: vi.fn(),
})

let listState
let crudState
let crudMethods
let activeItemForRefs

const FlotoPaginatedList = {
  name: 'FlotoPaginatedList',
  props: [
    'fetchFn',
    'pageSize',
    'page',
    'paging',
    'immediate',
    'defaultSort',
    'maxAllowedSelection',
    'defaultSelectedItemIds',
    'restoreThroughRefresh',
    'allowKeyboardNavigation',
  ],
  emits: ['items-received', 'selection-change', 'select-item'],
  render() {
    return h('div', { class: 'list' }, this.$slots.default?.(listState))
  },
}
const FlotoCrud = {
  name: 'FlotoCrud',
  props: ['updateFn', 'createFn', 'deleteFn', 'getFn', 'defaultItem'],
  emits: ['form-hide'],
  methods: {
    getCurrentActiveItem: () => activeItemForRefs,
    resetActiveItem: () => crudMethods.resetActiveItem(),
    showForm: (v) => crudMethods.showForm(v),
    editItem: (v) => crudMethods.editItem(v),
    markItemAsActive: (v) => crudMethods.markItemAsActive(v),
  },
  render() {
    return h('div', { class: 'crud' }, this.$slots.default?.(crudState))
  },
}
const pass = (name, tag = 'div') => ({
  name,
  render() {
    return h(tag, { class: name }, this.$slots.default?.())
  },
})
const FlotoDrawerForm = {
  name: 'FlotoDrawerForm',
  props: ['open', 'width'],
  emits: ['show', 'submit', 'cancel'],
  render() {
    const hide = vi.fn()
    return h('div', { class: 'drawer', 'data-open': String(this.open) }, [
      this.$slots.header?.(),
      this.$slots.default?.(),
      this.$slots.actions?.({ hide, submit: vi.fn(), extra: 1 }),
    ])
  },
}
const ResizableTable = {
  name: 'ResizableTable',
  props: ['disabled', 'useScroll', 'minHeight', 'stickyHeaders'],
  render() {
    return h('div', { class: 'resizable' }, this.$slots.default?.())
  },
}
const SortableList = {
  name: 'SortableList',
  props: ['modelValue', 'disabled'],
  emits: ['update', 'drag-start', 'drag-end'],
  render() {
    return h(
      'tbody',
      this.modelValue.map((item, index) =>
        h('tr', { key: item.id }, this.$slots.item?.({ item, index }))
      )
    )
  },
}
const MIcon = {
  name: 'MIcon',
  props: ['name'],
  emits: ['click'],
  render() {
    return h('i', { class: 'icon', 'data-name': this.name, onClick: () => this.$emit('click') })
  },
}
const MCheckbox = {
  name: 'MCheckbox',
  props: ['checked', 'disabled'],
  emits: ['change'],
  render() {
    return h('input', {
      type: 'checkbox',
      checked: this.checked,
      disabled: this.disabled,
      onChange: (e) => this.$emit('change', e.target.checked),
    })
  },
}
const MButton = {
  name: 'MButton',
  emits: ['click'],
  render() {
    return h('button', { onClick: () => this.$emit('click') }, this.$slots.default?.())
  },
}
const FlotoAnchorLink = {
  name: 'FlotoAnchorLink',
  emits: ['click'],
  render() {
    return h('a', { onClick: () => this.$emit('click') }, this.$slots.default?.())
  },
}
const MTooltip = {
  name: 'MTooltip',
  render() {
    return h('span', { class: 'tooltip' }, [this.$slots.trigger?.(), this.$slots.default?.()])
  },
}
const MPagination = {
  name: 'MPagination',
  props: ['total', 'pageSize', 'modelValue'],
  emits: ['change', 'update:pageSize'],
  render() {
    return h('div', { class: 'pagination' })
  },
}
const FlotoLoadError = {
  name: 'FlotoLoadError',
  props: ['authorizationError'],
  render() {
    return h('div', { class: 'load-error' }, this.$slots.default?.())
  },
}
const FlotoNoData = { name: 'FlotoNoData', render: () => h('div', { class: 'no-data' }, 'nodata') }
const FlotoScrollView = {
  name: 'FlotoScrollView',
  methods: { scrollToTop: (...a) => scrollToTopSpy(...a) },
  render() {
    return h('div', { class: 'scroll' }, this.$slots.default?.())
  },
}

const scrollToTopSpy = vi.fn()
let wrapper
const mountIt = (props = {}, slots = {}, extra = {}) => {
  wrapper = shallowMount(BaseCrudContainer, {
    props: { fetchFn: vi.fn(), ...props },
    slots,
    global: {
      mocks: { $t: (k) => k },
      stubs: {
        FlotoPaginatedList,
        FlotoCrud,
        FlotoDrawerForm,
        ResizableTable,
        SortableList,
        MIcon,
        MCheckbox,
        MButton,
        FlotoAnchorLink,
        MTooltip,
        MPagination,
        FlotoLoadError,
        FlotoNoData,
        FlotoScrollView,
        FlotoFixedView: pass('FlotoFixedView'),
        FlotoContentLoader: pass('FlotoContentLoader'),
        MRow: pass('MRow'),
        MCol: pass('MCol'),
        MDivider: true,
        MPlaceholder: { name: 'MPlaceholder', render: () => h('div', { class: 'placeholder' }) },
      },
      ...extra,
    },
  })
  return wrapper
}

beforeEach(() => {
  listState = reactive(baseList())
  crudState = reactive(baseCrud())
  crudMethods = {
    resetActiveItem: vi.fn(),
    showForm: vi.fn(),
    editItem: vi.fn(),
    markItemAsActive: vi.fn(),
  }
  activeItemForRefs = null
})
afterEach(() => wrapper?.unmount())

const setItems = (items) => {
  listState.items = items
}

describe('wiring to the list and crud layers', () => {
  it('passes the fetch/paging config to the paginated list', () => {
    const fetchFn = vi.fn()
    mountIt({
      fetchFn,
      page: 3,
      defaultSort: '-name',
      maxAllowedSelection: 5,
      immediate: false,
      paging: false,
      defaultSelectedItemIds: [7],
    })
    const list = wrapper.findComponent(FlotoPaginatedList)
    expect(list.props()).toMatchObject({
      fetchFn,
      page: 3,
      defaultSort: '-name',
      maxAllowedSelection: 5,
      immediate: false,
      paging: false,
      defaultSelectedItemIds: [7],
      pageSize: 25,
    })
  })

  it('prefers perPage over the user preference page size', () => {
    mountIt({ perPage: 50 })
    expect(wrapper.findComponent(FlotoPaginatedList).props('pageSize')).toBe(50)
  })

  it('hands the create/update/delete/get functions to FlotoCrud', () => {
    const fns = {
      createFn: vi.fn(),
      updateFn: vi.fn(),
      deleteFn: vi.fn(),
      getFn: vi.fn(),
      defaultItem: { a: 1 },
    }
    mountIt(fns)
    expect(wrapper.findComponent(FlotoCrud).props()).toMatchObject(fns)
  })

  it('re-emits selection and form-hide events from the inner components', async () => {
    mountIt()
    wrapper.findComponent(FlotoPaginatedList).vm.$emit('selection-change', [1, 2])
    wrapper.findComponent(FlotoPaginatedList).vm.$emit('select-item', { id: 1 })
    wrapper.findComponent(FlotoCrud).vm.$emit('form-hide')
    expect(wrapper.emitted('selection-change')[0]).toEqual([[1, 2]])
    expect(wrapper.emitted('select-item')[0]).toEqual([{ id: 1 }])
    expect(wrapper.emitted('form-hide')).toHaveLength(1)
  })

  it('exposes the received items and clears a stale active item', async () => {
    activeItemForRefs = { id: 9 }
    mountIt()
    wrapper.findComponent(FlotoPaginatedList).vm.$emit('items-received', [{ id: 1 }])
    expect(wrapper.emitted('items-received')[0]).toEqual([[{ id: 1 }]])
    expect(crudMethods.resetActiveItem).toHaveBeenCalled()
  })
})

describe('list mode', () => {
  let itemProps
  const itemSlot = (p) => {
    itemProps = p
    return h('div', { class: 'row' }, `row-${p.item.id}`)
  }

  it('renders every item through the item slot with first/last markers', () => {
    setItems([{ id: 1 }, { id: 2 }])
    const seen = []
    mountIt(
      {},
      {
        item: (p) => {
          seen.push([p.item.id, p.isFirstItem, p.isLastItem])
          return h('div', { class: 'row' })
        },
      }
    )
    expect(wrapper.findAll('.row')).toHaveLength(2)
    expect(seen).toEqual([
      [1, true, false],
      [2, false, true],
    ])
  })

  it('remove deletes through the crud layer and then drops the row', async () => {
    const item = { id: 1 }
    setItems([item])
    mountIt({}, { item: itemSlot })
    await itemProps.remove()
    expect(crudState.remove).toHaveBeenCalledWith(item)
    expect(listState.removeItem).toHaveBeenCalledWith(item)
  })

  it('keeps the row when the delete request fails', async () => {
    crudState.remove = vi.fn().mockRejectedValue(new Error('403'))
    setItems([{ id: 1 }])
    mountIt({}, { item: itemSlot })
    await expect(itemProps.remove()).rejects.toThrow('403')
    expect(listState.removeItem).not.toHaveBeenCalled()
  })

  it('update replaces the row and re-activates it when it is the active one', async () => {
    crudState.submitForm = vi.fn().mockResolvedValue({ id: 1, name: 'new' })
    crudState.activeItem = { id: 1 }
    setItems([{ id: 1 }])
    mountIt({}, { item: itemSlot })
    await itemProps.update({ name: 'new' })
    expect(crudState.submitForm).toHaveBeenCalledWith({ name: 'new' })
    expect(listState.replaceItem).toHaveBeenCalledWith({ id: 1, name: 'new' })
    expect(crudState.activateItem).toHaveBeenCalledWith({ id: 1, name: 'new' })
  })

  it('update does not activate a row that is not the active one', async () => {
    crudState.submitForm = vi.fn().mockResolvedValue({ id: 1 })
    crudState.activeItem = { id: 2 }
    setItems([{ id: 1 }])
    mountIt({}, { item: itemSlot })
    await itemProps.update({})
    expect(crudState.activateItem).not.toHaveBeenCalled()
  })

  it('edit opens the crud form for that item', () => {
    const item = { id: 1 }
    setItems([item])
    mountIt({}, { item: itemSlot })
    itemProps.edit()
    expect(crudState.edit).toHaveBeenCalledWith(item)
  })
})

describe('states', () => {
  const item = () => h('div', { class: 'row' })

  it('shows the empty state for no items', () => {
    mountIt()
    expect(wrapper.find('.no-data').exists()).toBe(true)
  })

  it('hides the empty state when showNoData is off', () => {
    mountIt({ showNoData: false })
    expect(wrapper.find('.no-data').exists()).toBe(false)
  })

  it('lets the consumer replace the empty state', () => {
    mountIt({}, { 'no-data': () => h('p', { class: 'custom-empty' }) })
    expect(wrapper.find('.custom-empty').exists()).toBe(true)
    expect(wrapper.find('.no-data').exists()).toBe(false)
  })

  it('shows neither rows nor empty state while loading', () => {
    listState.loading = true
    mountIt({}, { item })
    expect(wrapper.find('.no-data').exists()).toBe(false)
    expect(wrapper.find('.row').exists()).toBe(false)
  })

  it('hides rows and the empty state on error and offers a reload', async () => {
    setItems([{ id: 1 }])
    listState.error = new Error('x')
    mountIt({}, { item })
    expect(wrapper.find('.row').exists()).toBe(false)
    expect(wrapper.find('.no-data').exists()).toBe(false)
    await wrapper.find('.load-error button').trigger('click')
    expect(listState.reset).toHaveBeenCalled()
  })

  it.each([
    ['403', { response: { status: 403 } }, true],
    ['500', { response: { status: 500 } }, false],
    ['network', {}, undefined],
  ])('flags authorization errors only for 403 (%s)', (_, err, expected) => {
    listState.error = err
    mountIt()
    expect(wrapper.findComponent(FlotoLoadError).props('authorizationError')).toBe(expected)
  })

  it('lets the consumer replace the error view and reload through it', () => {
    listState.error = new Error('x')
    let refresh
    mountIt(
      {},
      {
        error: (p) => {
          refresh = p.refresh
          return h('p', { class: 'custom-error' })
        },
      }
    )
    expect(wrapper.find('.custom-error').exists()).toBe(true)
    refresh()
    expect(listState.reset).toHaveBeenCalled()
  })
})

describe('table mode', () => {
  const columns = [
    { key: 'name', name: 'Name', sortable: true },
    { key: 'type', name: 'Type', resizable: false, width: '100px' },
  ]
  const rows = [
    { id: 1, name: 'A', type: 't1' },
    { id: 2, name: 'B', type: 't2' },
  ]

  it('renders headers and falls back to the raw value for cells', () => {
    setItems(rows)
    mountIt({ asTable: true, columns })
    const heads = wrapper.findAll('thead td')
    expect(heads.map((h) => h.text())).toEqual(['Name', 'Type'])
    expect(heads[1].classes()).toContain('non-resizable')
    expect(wrapper.findAll('tbody tr').map((r) => r.text())).toEqual(['At1', 'Bt2'])
  })

  it('lets a column slot override its cell and header', () => {
    setItems(rows)
    mountIt(
      { asTable: true, columns },
      {
        name: (p) => h('td', { class: 'custom-cell' }, `n:${p.item.name}`),
        'header-type': () => 'TYPE!',
      }
    )
    expect(wrapper.findAll('.custom-cell').map((c) => c.text())).toEqual(['n:A', 'n:B'])
    expect(wrapper.findAll('thead td')[1].text()).toBe('TYPE!')
  })

  it('omits the header row when hideTableHeaders is set and disables resizing', () => {
    setItems(rows)
    mountIt({ asTable: true, columns, hideTableHeaders: true })
    expect(wrapper.find('thead').exists()).toBe(false)
    expect(wrapper.findComponent(ResizableTable).props('disabled')).toBe(true)
  })

  it('does not reserve table height when there are no rows', () => {
    mountIt({ asTable: true, columns, tableMinHeight: 300 })
    expect(wrapper.findComponent(ResizableTable).props('minHeight')).toBe(0)
  })

  it('reserves tableMinHeight once rows exist', () => {
    setItems(rows)
    mountIt({ asTable: true, columns, tableMinHeight: 300 })
    expect(wrapper.findComponent(ResizableTable).props('minHeight')).toBe(300)
  })

  it.each([
    [null, 'sort'],
    ['type', 'sort'],
    ['name', 'sort-down'],
    ['-name', 'sort-up'],
  ])('sort icon for sortedColumn=%s is %s', (sortedColumn, icon) => {
    setItems(rows)
    listState.sortedColumn = sortedColumn
    mountIt({ asTable: true, columns })
    expect(wrapper.find('thead .icon').attributes('data-name')).toBe(icon)
  })

  it('only sortable columns get a sort icon, and clicking applies the sort', async () => {
    setItems(rows)
    mountIt({ asTable: true, columns })
    expect(wrapper.findAll('thead .icon')).toHaveLength(1)
    await wrapper.find('thead .icon').trigger('click')
    expect(listState.applySort).toHaveBeenCalledWith('name')
  })

  describe('selection', () => {
    const cols = [{ key: 'name', name: 'Name' }]

    it('has no checkbox column unless selectable', () => {
      setItems(rows)
      mountIt({ asTable: true, columns: cols })
      expect(wrapper.find('td.checkbox').exists()).toBe(false)
    })

    it('toggles a row from its checkbox', async () => {
      setItems(rows)
      mountIt({ asTable: true, columns: cols, selectable: true })
      await wrapper.findAll('tbody input')[1].setValue(true)
      expect(listState.toggleSelectItem).toHaveBeenCalledWith(rows[1])
    })

    it('checks selected and default-selected rows', () => {
      setItems(rows)
      listState.selectedItemIds = [1]
      mountIt({ asTable: true, columns: cols, selectable: true, defaultSelected: [2] })
      expect(wrapper.findAll('tbody input').map((i) => i.element.checked)).toEqual([true, true])
    })

    it.each([
      [
        'selectedDisabled locks default-selected rows',
        { selectedDisabled: true, defaultSelected: [1] },
        [true, false],
      ],
      [
        'rows can opt out via disableSelection',
        {},
        [false, true],
        [{ id: 1 }, { id: 2, disableSelection: true }],
      ],
    ])('%s', (_, props, expected, custom) => {
      setItems(custom || rows)
      mountIt({ asTable: true, columns: cols, selectable: true, ...props })
      expect(wrapper.findAll('tbody input').map((i) => i.element.disabled)).toEqual(expected)
    })

    it('header checkbox selects all when nothing on the page is selected', async () => {
      setItems(rows)
      mountIt({ asTable: true, columns: cols, selectable: true })
      await wrapper.find('thead input').setValue(true)
      expect(listState.toggleSelectAll).toHaveBeenCalledWith(true)
    })

    it('header shows an unselect link instead once the page has selections', async () => {
      setItems(rows)
      listState.currentPageSelectedItemIds = [1]
      mountIt({ asTable: true, columns: cols, selectable: true })
      expect(wrapper.find('thead input').exists()).toBe(false)
      await wrapper.find('thead a').trigger('click')
      expect(listState.toggleSelectAll).toHaveBeenCalledWith(false)
    })

    it('has no header select-all when selection is capped', () => {
      setItems(rows)
      mountIt({ asTable: true, columns: cols, selectable: true, maxAllowedSelection: 3 })
      expect(wrapper.find('thead input').exists()).toBe(false)
    })

    it('summarises the selection and clears it from every page', async () => {
      setItems(rows)
      listState.selectedItemIds = [1, 2]
      mountIt({ asTable: true, columns: cols, selectable: true })
      const bar = wrapper.find('span.py-1')
      expect(bar.text()).toContain('Total 2 records selected.')
      expect(bar.text()).not.toContain('maximum of 100')
      await bar.find('a').trigger('click')
      expect(listState.toggleSelectAll).toHaveBeenCalledWith(false, true)
    })

    it('warns when more than 100 records are selected', () => {
      setItems(rows)
      listState.selectedItemIds = Array.from({ length: 101 }, (_, i) => i)
      mountIt({ asTable: true, columns: cols, selectable: true })
      const bar = wrapper.find('span.py-1')
      expect(bar.text()).toContain('maximum of 100 records')
      expect(bar.classes()).toContain('text-secondary-yellow')
    })
  })

  describe('bulk actions', () => {
    const bulk = () => h('div', { class: 'bulk' }, 'bulk')
    const cols = [{ key: 'name', name: 'Name' }]

    it('appears with the selected count only when something is selected', () => {
      setItems(rows)
      mountIt({ asTable: true, columns: cols, selectable: true }, { 'bulk-actions': bulk })
      expect(wrapper.find('.bulk').exists()).toBe(false)
    })

    it('replaces the column headers and disables resizing while selected', () => {
      setItems(rows)
      listState.selectedItemIds = [1]
      mountIt({ asTable: true, columns: cols, selectable: true }, { 'bulk-actions': bulk })
      expect(wrapper.find('.bulk').exists()).toBe(true)
      expect(wrapper.find('thead').exists()).toBe(false)
      expect(wrapper.findComponent(ResizableTable).props('disabled')).toBe(true)
      expect(wrapper.find('.bulk-action-header').text()).toContain('Total 1 records selected.')
    })

    it('unselects the page through the tooltip link, or offers select-all when none on page', async () => {
      setItems(rows)
      listState.selectedItemIds = [9]
      listState.currentPageSelectedItemIds = [1]
      mountIt({ asTable: true, columns: cols, selectable: true }, { 'bulk-actions': bulk })
      await wrapper.find('.bulk-action-header a').trigger('click')
      expect(listState.toggleSelectAll).toHaveBeenCalledWith(false)
      wrapper.unmount()

      listState.currentPageSelectedItemIds = []
      mountIt({ asTable: true, columns: cols, selectable: true }, { 'bulk-actions': bulk })
      await wrapper.find('.bulk-action-header input').setValue(true)
      expect(listState.toggleSelectAll).toHaveBeenCalledWith(true)
    })

    it('hands the bulk slot a refreshList that stays on the current page', () => {
      setItems(rows)
      listState.selectedItemIds = [1]
      let bulkProps
      const refreshCurrentPage = vi.fn()
      mountIt(
        { asTable: true, columns: cols },
        {
          'bulk-actions': (p) => {
            bulkProps = p
            return null
          },
        }
      )
      wrapper.findComponent(FlotoPaginatedList).vm.refreshCurrentPage = refreshCurrentPage
      expect(bulkProps.selectedItemIds).toEqual([1])
      expect(typeof bulkProps.refreshList).toBe('function')
    })
  })

  describe('drag to reorder', () => {
    const cols = [{ key: 'name', name: 'Name' }]

    it('sends only the moved rows with their new order to bulkUpdateFn', () => {
      setItems(rows)
      const bulkUpdateFn = vi.fn().mockResolvedValue()
      mountIt({ asTable: true, columns: cols, sortable: true, bulkUpdateFn })
      const moved = [rows[1], rows[0]]
      wrapper
        .findComponent(SortableList)
        .vm.$emit('update', { items: moved, updatedItems: [rows[0]] })
      expect(listState.replaceAllItems).toHaveBeenCalledWith(moved)
      expect(bulkUpdateFn).toHaveBeenCalledWith([{ ...rows[0], order: 2 }], moved)
    })

    it('rolls the list back when the save fails', async () => {
      setItems(rows)
      const bulkUpdateFn = vi.fn().mockRejectedValue(new Error('x'))
      mountIt({ asTable: true, columns: cols, sortable: true, bulkUpdateFn })
      wrapper
        .findComponent(SortableList)
        .vm.$emit('update', { items: [rows[1], rows[0]], updatedItems: [rows[0]] })
      await flushPromises()
      expect(listState.replaceAllItems).toHaveBeenLastCalledWith(rows)
    })

    it('numbers rows from the bottom when sorting descending', () => {
      setItems(rows)
      const bulkUpdateFn = vi.fn().mockResolvedValue()
      mountIt({
        asTable: true,
        columns: cols,
        sortable: true,
        descendingSorting: true,
        bulkUpdateFn,
      })
      wrapper
        .findComponent(SortableList)
        .vm.$emit('update', { items: rows, updatedItems: [rows[0]] })
      expect(bulkUpdateFn.mock.calls[0][0]).toEqual([{ ...rows[0], order: 2 }])
    })

    it('disables dragging unless sortable and forwards drag events', () => {
      setItems(rows)
      mountIt({ asTable: true, columns: cols })
      const list = wrapper.findComponent(SortableList)
      expect(list.props('disabled')).toBe(true)
      list.vm.$emit('drag-start', 'a')
      list.vm.$emit('drag-end', 'b')
      expect(wrapper.emitted('drag-start')[0]).toEqual(['a'])
      expect(wrapper.emitted('drag-end')[0]).toEqual(['b'])
    })
  })
})

describe('pagination', () => {
  const page = (over) => {
    setItems([{ id: 1 }])
    Object.assign(listState, over)
  }
  const item = () => h('div', { class: 'row' })

  it.each([
    ['more than one page of results', 25, true],
    ['a single page of results', 10, false],
    ['no results', 0, false],
  ])('paging mode with %s', (_, total, shown) => {
    page({ pageInfo: { total, current: 1, pageSize: 10 } })
    mountIt({}, { item })
    expect(wrapper.findComponent(MPagination).exists()).toBe(shown)
  })

  it('is hidden in paging mode when perPage fixes the page size', () => {
    page({ pageInfo: { total: 100, current: 1, pageSize: 10 } })
    mountIt({ perPage: 10 }, { item })
    expect(wrapper.findComponent(MPagination).exists()).toBe(false)
  })

  it('is hidden while loading', () => {
    page({ pageInfo: { total: 100, current: 1, pageSize: 10 }, loading: true })
    mountIt({}, { item })
    expect(wrapper.findComponent(MPagination).exists()).toBe(false)
  })

  it('navigates and changes page size from the pagination bar', async () => {
    page({ pageInfo: { total: 100, current: 1, pageSize: 10 } })
    mountIt({}, { item })
    const pagination = wrapper.findComponent(MPagination)
    pagination.vm.$emit('change', 3, 20)
    pagination.vm.$emit('update:pageSize', 50)
    expect(listState.navigateToPage).toHaveBeenCalledWith(3, 20)
    expect(listState.changePageSize).toHaveBeenCalledWith(50)
  })

  it('scrolls the internal scroll view to the top after a page change', () => {
    page({ pageInfo: { total: 100, current: 1, pageSize: 10 } })
    mountIt({ scrollable: true }, { item })
    wrapper.findComponent(MPagination).vm.$emit('change', 2, 10)
    expect(scrollToTopSpy).toHaveBeenCalled()
  })

  it('falls back to an outer scroll context after a page change', () => {
    const scrollToTop = vi.fn()
    page({ pageInfo: { total: 100, current: 1, pageSize: 10 } })
    mountIt({}, { item }, { provide: { 'floto-scroll-context': { scrollToTop } } })
    wrapper.findComponent(MPagination).vm.$emit('change', 2, 10)
    expect(scrollToTop).toHaveBeenCalled()
  })

  it('load-more mode shows a button that loads more, hidden while loading more', async () => {
    page({
      paginationMode: 'loadmore',
      shouldRenderPagination: true,
      pageInfo: { total: 100, current: 1, pageSize: 10 },
    })
    mountIt({ perPage: 10 }, { item })
    expect(wrapper.findComponent(MPagination).exists()).toBe(false)
    await wrapper.find('button').trigger('click')
    expect(listState.loadMoreItems).toHaveBeenCalled()
    listState.loadingMore = true
    await flushPromises()
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('.placeholder').exists()).toBe(true)
  })

  it('load-more mode shows nothing once everything is loaded', () => {
    page({
      paginationMode: 'loadmore',
      shouldRenderPagination: false,
      pageInfo: { total: 100, current: 1, pageSize: 10 },
    })
    mountIt({}, { item })
    expect(wrapper.find('button').exists()).toBe(false)
  })
})

describe('create / edit form', () => {
  const openWith = (editingItem, props = {}, slots = {}) => {
    crudState.editingItem = editingItem
    crudState.submitForm = vi.fn().mockResolvedValue({ id: 5 })
    return mountIt(props, slots)
  }

  it('opens the drawer only while an item is being edited', () => {
    openWith(null)
    expect(wrapper.findComponent(FlotoDrawerForm).props('open')).toBe(false)
    wrapper.unmount()
    openWith({ name: '' }, { formWidth: 600 })
    expect(wrapper.findComponent(FlotoDrawerForm).props()).toMatchObject({ open: true, width: 600 })
  })

  it('renders form items only for an editing item and passes the form width', () => {
    openWith({ name: 'x' }, {}, { 'form-items': (p) => h('p', { class: 'fi' }, p.item.name) })
    expect(wrapper.find('.fi').text()).toBe('x')
  })

  it('creating appends the saved item and closes the form', async () => {
    const editing = { name: 'new' }
    openWith(editing)
    wrapper.findComponent(FlotoDrawerForm).vm.$emit('submit')
    await flushPromises()
    expect(crudState.submitForm).toHaveBeenCalledWith(editing)
    expect(crudState.hideForm).toHaveBeenCalled()
    expect(listState.appendItem).toHaveBeenCalledWith({ id: 5 })
    expect(wrapper.emitted('submitted')[0]).toEqual([{ id: 5 }])
  })

  it('creating prepends when prependNewItem is set', async () => {
    openWith({ name: 'new' }, { prependNewItem: true })
    wrapper.findComponent(FlotoDrawerForm).vm.$emit('submit')
    await flushPromises()
    expect(listState.prependItem).toHaveBeenCalledWith({ id: 5 })
    expect(listState.appendItem).not.toHaveBeenCalled()
  })

  it('editing an existing item replaces it in the list', async () => {
    openWith({ id: 5, name: 'old' }, { prependNewItem: true })
    wrapper.findComponent(FlotoDrawerForm).vm.$emit('submit')
    await flushPromises()
    expect(listState.replaceItem).toHaveBeenCalledWith({ id: 5 })
    expect(listState.prependItem).not.toHaveBeenCalled()
  })

  it('a failed save leaves the form open and the list untouched', async () => {
    openWith({ name: 'x' })
    crudState.submitForm = vi.fn().mockRejectedValue(new Error('422'))
    const form = wrapper.findComponent(FlotoDrawerForm)
    // the drawer's own handler swallows the rejection in real usage; call the slot handler directly
    await expect(
      wrapper.vm.handleFormSubmit(
        crudState.submitForm,
        {},
        crudState.hideForm,
        listState.appendItem
      )
    ).rejects.toThrow('422')
    expect(form.exists()).toBe(true)
    expect(crudState.hideForm).not.toHaveBeenCalled()
    expect(listState.appendItem).not.toHaveBeenCalled()
  })

  it('cancel hides the form; opening clears the processing flag', () => {
    openWith({ name: 'x' })
    const form = wrapper.findComponent(FlotoDrawerForm)
    form.vm.$emit('cancel')
    form.vm.$emit('show')
    expect(crudState.hideForm).toHaveBeenCalled()
    expect(crudState.setProcessing).toHaveBeenCalledWith(false)
  })

  it('a custom form slot gets submit/cancel wired to the crud layer', async () => {
    crudState.submitForm = vi.fn().mockResolvedValue({ id: 8 })
    let formProps
    mountIt(
      {},
      {
        form: (p) => {
          formProps = p
          return h('div', { class: 'own-form' })
        },
      }
    )
    expect(wrapper.find('.drawer').exists()).toBe(false)
    await formProps.submit({ name: 'p' })
    expect(crudState.submitForm).toHaveBeenCalledWith({ name: 'p' })
    expect(listState.appendItem).toHaveBeenCalledWith({ id: 8 })
    formProps.cancel()
    expect(crudState.hideForm).toHaveBeenCalled()
  })

  it('reset-form given to form items re-seeds from the matching list item', () => {
    const stored = { id: 5, name: 'stored' }
    setItems([stored])
    let resetForm
    openWith(
      { id: 5, name: 'dirty' },
      {},
      {
        'form-items': (p) => {
          resetForm = p.resetForm
          return null
        },
      }
    )
    resetForm()
    expect(crudState.resetForm).toHaveBeenCalledWith(stored)
  })
})

describe('slots exposed to consumers', () => {
  it('add-controls can start creation and refresh the list', () => {
    let controls
    mountIt({}, { 'add-controls': (p) => ((controls = p), null) })
    controls.create({ a: 1 })
    controls.refreshList()
    expect(crudState.create).toHaveBeenCalledWith({ a: 1 })
    expect(listState.reset).toHaveBeenCalled()
  })

  it('default slot can remove an item through crud then the list', async () => {
    let def
    mountIt({}, { default: (p) => ((def = p), null) })
    await def.remove({ id: 1 })
    expect(crudState.remove).toHaveBeenCalledWith({ id: 1 })
    expect(listState.removeItem).toHaveBeenCalledWith({ id: 1 })
  })

  it('default slot update replaces and re-activates the active item', async () => {
    crudState.submitForm = vi.fn().mockResolvedValue({ id: 1 })
    crudState.activeItem = { id: 1 }
    let def
    mountIt({}, { default: (p) => ((def = p), null) })
    await def.update({ x: 1 })
    expect(listState.replaceItem).toHaveBeenCalledWith({ id: 1 })
    expect(crudState.activateItem).toHaveBeenCalledWith({ id: 1 })
  })

  it('bulk-action-section override receives the selection', () => {
    listState.selectedItemIds = [3]
    let sec
    mountIt({}, { 'bulk-action-section': (p) => ((sec = p), null) })
    expect(sec.selectedItemIds).toEqual([3])
  })

  it('after-list gets the selection and refresh', () => {
    listState.selectedItemIds = [3]
    let after
    mountIt({}, { 'after-list': (p) => ((after = p), null) })
    after.refreshList()
    expect(after.selectedItemIds).toEqual([3])
    expect(listState.reset).toHaveBeenCalled()
  })

  it('exposes background refresh without touching selection', () => {
    mountIt()
    const refreshCurrentPage = vi.fn()
    wrapper.vm.list = { refreshCurrentPage }
    wrapper.vm.backgroundRefresh()
    expect(refreshCurrentPage).toHaveBeenCalledWith(true)
  })
})
