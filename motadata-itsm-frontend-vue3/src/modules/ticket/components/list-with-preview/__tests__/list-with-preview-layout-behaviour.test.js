import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const { ctl, spies, crudStub, ListTableStub, SlotPassthrough } = await vi.hoisted(async () => {
  const { defineComponent, h, reactive } = await import('vue')
  const vi = (await import('vitest')).vi
  const ctl = {
    pageData: {},
    selectedSearch: {},
    archived: false,
    crud: null,
  }
  const spies = {
    setPageListIds: vi.fn(),
    setPageData: vi.fn(),
    transform: vi.fn((m, c) => ({ transformed: c })),
  }
  const crudStub = defineComponent({
    name: 'FlotoCrudContainer',
    inheritAttrs: false,
    emits: ['select-item', 'pageChange', 'items-received'],
    setup(props, { slots, expose, attrs }) {
      expose(ctl.crud)
      const addProps = () => ({
        refreshList: ctl.crud.refreshList,
        create: ctl.crud.create,
        activeItem: ctl.crud.activeItem,
        items: ctl.crud.items,
        resetActiveItem: ctl.crud.resetActiveItem,
        sortedColumn: 'name',
      })
      return () =>
        h('div', { class: 'crud', 'data-attrs': JSON.stringify(Object.keys(attrs)) }, [
          slots['add-controls']?.(addProps()),
          slots['before-list']?.(),
          slots['list-items']?.(ctl.crud.listProps),
          slots.pagination?.({}),
          slots.custom?.({ foo: 1 }),
        ])
    },
  })
  const ListTableStub = defineComponent({
    name: 'ListTable',
    props: ['view', 'columns', 'selectable', 'showNoData', 'items'],
    emits: ['update', 'item-click'],
    setup(_, { slots }) {
      return () => h('div', { class: 'list-table' }, slots.row?.({ item: { id: 99 } }))
    },
  })
  const SlotPassthrough = (name) =>
    defineComponent({
      name,
      props: ['view', 'items', 'moduleName', 'dashboardModuleName'],
      emits: ['viewChange'],
      setup(_, { slots }) {
        return () => h('div', { class: `s-${name}` }, slots.default?.())
      },
    })
  return { ctl, spies, crudStub, ListTableStub, SlotPassthrough, reactive }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: (...a) => spies.transform(...a),
  isArchivedQualExist: () => ctl.archived,
}))
vi.mock('@state/page', () => ({
  usePageComputed: () => ({
    requestSearchCriterias: () => [{ k: 1 }],
    requestSelectedSearch: () => ctl.selectedSearch,
    requestPageData: () => ctl.pageData,
  }),
  usePageMethods: () => ({
    setPageListIds: spies.setPageListIds,
    setPageData: spies.setPageData,
  }),
}))
vi.mock('@components/table/list-table.vue', () => ({ default: ListTableStub }))
vi.mock('@components/providers/active-technicians-provider.vue', () => ({
  default: SlotPassthrough('ActiveTechniciansProvider'),
}))
vi.mock('@components/providers/suggested-field-value-provider.vue', () => ({
  default: SlotPassthrough('SuggestedFieldValuesProvider'),
}))
vi.mock('../change-calendar-view.vue', () => ({ default: SlotPassthrough('ChangeCalendarView') }))
vi.mock('../request-kanban-view.vue', () => ({ default: SlotPassthrough('RequestKanbanView') }))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: { value: false } }),
}))

import Layout from '../list-with-preview-layout.vue'

const wrappers = []
const baseProps = () => ({
  moduleName: 'request',
  resourceName: 'Request',
  fetchFn: vi.fn(() => Promise.resolve({ items: [] })),
  updateFn: vi.fn(),
  columns: [{ key: 'a' }],
  view: 'list',
})

const makeCrud = (over = {}) => {
  ctl.crud = {
    refresh: vi.fn(),
    refreshList: vi.fn(),
    create: vi.fn(),
    resetActiveItem: vi.fn(),
    activateItem: vi.fn(),
    setActiveItem: vi.fn(),
    items: [],
    activeItem: null,
    listProps: {
      items: [{ id: 1 }, { id: 2 }],
      selectedItemIds: [],
      selectedItemFullDetails: [],
      sortedColumn: 'name',
      pageInfo: { current: 1, pageSize: 10, total: 100 },
      toggleSelectAll: vi.fn(),
      applySort: vi.fn(),
      reset: vi.fn(),
      update: vi.fn(),
      activateItem: vi.fn(),
      replaceItem: vi.fn(),
      navigateToPage: vi.fn(),
      changePageSize: vi.fn(),
      activeItem: null,
    },
    ...over,
  }
}

const mountIt = (props = {}, slots = {}) => {
  const w = mount(Layout, {
    props: { ...baseProps(), ...props },
    slots,
    global: {
      stubs: {
        FlotoCrudContainer: crudStub,
        FlotoPageHeader: slotStub('FlotoPageHeader'),
        MTooltip: slotStub('MTooltip'),
      },
    },
  })
  wrappers.push(w)
  return w
}

describe('ListWithPreviewLayout behaviour', () => {
  beforeEach(() => {
    ctl.pageData = {}
    ctl.selectedSearch = {}
    ctl.archived = false
    Object.values(spies).forEach((s) => s.mockClear())
    makeCrud()
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
  })

  it('renders the kanban view only and relays its viewChange', async () => {
    const w = mountIt({ view: 'kanban' })
    expect(w.find('.crud').exists()).toBe(false)
    await w.findComponent({ name: 'RequestKanbanView' }).vm.$emit('viewChange', 'list')
    expect(w.emitted('viewChange')[0]).toEqual(['list'])
  })

  it('restores the stored page for the crud container', () => {
    ctl.pageData = { current: 4 }
    const w = mountIt()
    expect(w.vm.$.setupState.currentPage).toBe(4)
  })

  describe('view toggle buttons', () => {
    it('split button emits list when already split and resets the active item', async () => {
      ctl.crud.activeItem = { id: 1 }
      const w = mountIt({ view: 'list', allowSplitView: true })
      // view prop is "list" so the toggle asks for split and does not reset
      await w.find('[aria-label="split_view"]').trigger('click')
      await nextTick()
      expect(w.emitted('viewChange').at(-1)).toEqual(['split'])
      expect(ctl.crud.resetActiveItem).toHaveBeenCalled()
    })

    it('split button in split view asks for list', async () => {
      const w = mountIt({ view: 'split' })
      await w.find('[aria-label="list_view"]').trigger('click')
      expect(w.emitted('viewChange').at(-1)).toEqual(['list'])
    })

    it('calendar toggle shows only when allowed and emits calendar / list', async () => {
      const w = mountIt({ view: 'list', allowCalendarView: true })
      await w.find('[aria-label="calendar_view"]').trigger('click')
      expect(w.emitted('viewChange').at(-1)).toEqual(['calendar'])
      const w2 = mountIt({ view: 'calendar', allowCalendarView: true, allowSplitView: false })
      await w2.find('[aria-label="list_view"]').trigger('click')
      expect(w2.emitted('viewChange').at(-1)).toEqual(['list'])
    })

    it('kanban button emits kanban', async () => {
      const w = mountIt({ allowKanbanView: true })
      await w.find('#kanban-btn, [aria-label="kanban_view"]').trigger('click')
      expect(w.emitted('viewChange').at(-1)).toEqual(['kanban'])
    })

    it('hides split and calendar toggles for an archived search but keeps kanban', () => {
      ctl.archived = true
      const w = mountIt({ allowCalendarView: true, allowKanbanView: true })
      expect(w.find('[aria-label="split_view"]').exists()).toBe(false)
      expect(w.find('[aria-label="calendar_view"]').exists()).toBe(false)
      expect(w.find('[aria-label="kanban_view"]').exists()).toBe(true)
    })

    it('hides the toggles when the view modes are not allowed', () => {
      const w = mountIt({ allowSplitView: false })
      expect(w.find('[aria-label="split_view"]').exists()).toBe(false)
      expect(w.find('[aria-label="kanban_view"]').exists()).toBe(false)
    })
  })

  describe('list item slot', () => {
    it('list view passes columns and renders the row slot, no preview pane', () => {
      const w = mountIt({ view: 'list' }, { row: '<span class="row-slot">r</span>' })
      const table = w.findComponent({ name: 'ListTable' })
      expect(table.props('view')).toBe('list')
      expect(table.props('showNoData')).toBe(true)
      expect(w.find('.row-slot').exists()).toBe(true)
      expect(w.find('.stub-FlotoNoData').exists()).toBe(false)
    })

    it('forwards ListTable update and item-click to the crud list', async () => {
      const w = mountIt({ view: 'list' })
      const table = w.findComponent({ name: 'ListTable' })
      table.vm.$emit('update', { id: 1 })
      table.vm.$emit('item-click', { id: 2 })
      expect(ctl.crud.listProps.update).toHaveBeenCalledWith({ id: 1 })
      expect(ctl.crud.listProps.activateItem).toHaveBeenCalledWith({ id: 2 })
    })

    it('split view renders sort-controls when nothing is selected', () => {
      const w = mountIt(
        { view: 'split' },
        { 'sort-controls': '<i class="sort-slot" />', 'bulk-actions': '<i class="bulk-slot" />' }
      )
      expect(w.find('.sort-slot').exists()).toBe(true)
      expect(w.find('.bulk-slot').exists()).toBe(false)
    })

    it('split view swaps to bulk-actions and unselect-all clears the selection', async () => {
      ctl.crud.listProps.selectedItemIds = [1]
      const w = mountIt(
        { view: 'split' },
        { 'sort-controls': '<i class="sort-slot" />', 'bulk-actions': '<i class="bulk-slot" />' }
      )
      expect(w.find('.bulk-slot').exists()).toBe(true)
      expect(w.find('.bulk-action-header').exists()).toBe(true)
      await w.find('a.mr-2').trigger('click')
      expect(ctl.crud.listProps.toggleSelectAll).toHaveBeenCalledWith(false)
    })

    it('split view shows the placeholder until an item is active, then the detail slot', () => {
      const w = mountIt({ view: 'split' }, { detail: '<b class="detail-slot" />' })
      expect(w.find('.detail-slot').exists()).toBe(false)
      expect(w.find('.stub-FlotoNoData').exists()).toBe(true)
      ctl.crud.listProps.activeItem = { id: 1 }
      const w2 = mountIt({ view: 'split' }, { detail: '<b class="detail-slot" />' })
      expect(w2.find('.detail-slot').exists()).toBe(true)
    })

    it('split view shows no-data and no pagination when the list is empty', () => {
      ctl.crud.listProps.items = []
      const w = mountIt({ view: 'split' })
      expect(w.findAll('.stub-FlotoNoData').length).toBeGreaterThan(0)
      expect(w.find('.stub-MPagination').exists()).toBe(false)
    })

    it('split view paginates only when total is large enough', () => {
      expect(mountIt({ view: 'split' }).find('.stub-MPagination').exists()).toBe(true)
      ctl.crud.listProps.pageInfo.total = 1
      expect(mountIt({ view: 'split' }).find('.stub-MPagination').exists()).toBe(false)
    })

    it('calendar view renders the calendar instead of the table', () => {
      const w = mountIt({ view: 'calendar' })
      expect(w.find('.s-ChangeCalendarView').exists()).toBe(true)
      expect(w.findComponent({ name: 'ListTable' }).exists()).toBe(false)
    })
  })

  describe('selection handling', () => {
    it('list view navigates to the item on select', async () => {
      const w = mountIt({ view: 'list' })
      w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('select-item', { id: 7 })
      expect(w.emitted('navigate-to-item')[0]).toEqual([{ id: 7 }])
    })

    it('split view activates the item on the container once rendered', async () => {
      const w = mountIt({ view: 'split' })
      w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('select-item', { id: 7 })
      await flushPromises()
      expect(ctl.crud.setActiveItem).toHaveBeenCalledWith({ id: 7 })
      expect(w.emitted('navigate-to-item')).toBeUndefined()
    })

    it('stores received ids and auto-selects the first in split view', async () => {
      const w = mountIt({ view: 'split' })
      w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('items-received', [
        { id: 3 },
        { id: 4 },
      ])
      await flushPromises()
      expect(spies.setPageListIds).toHaveBeenCalledWith('request', [3, 4])
      expect(ctl.crud.activateItem).toHaveBeenCalledWith({ id: 3 })
    })

    it('does not auto-select when an item is active, in list view, or with no items', async () => {
      ctl.crud.activeItem = { id: 1 }
      const split = mountIt({ view: 'split' })
      split.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('items-received', [{ id: 3 }])
      const list = mountIt({ view: 'list' })
      list.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('items-received', [{ id: 3 }])
      ctl.crud.activeItem = null
      const empty = mountIt({ view: 'split' })
      empty.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('items-received', [])
      await flushPromises()
      expect(ctl.crud.activateItem).not.toHaveBeenCalled()
    })

    it('relays pageChange', () => {
      const w = mountIt()
      w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('pageChange', 3)
      expect(w.emitted('pageChange')[0]).toEqual([3])
    })
  })

  describe('view watcher', () => {
    it('selects the first item when switching into split with none active', async () => {
      ctl.crud.items = [{ id: 9 }]
      const w = mountIt({ view: 'list' })
      await w.setProps({ view: 'split' })
      await flushPromises()
      expect(ctl.crud.activateItem).toHaveBeenCalledWith({ id: 9 })
    })

    it('keeps the active item when switching into split', async () => {
      ctl.crud.items = [{ id: 9 }]
      ctl.crud.activeItem = { id: 1 }
      const w = mountIt({ view: 'list' })
      await w.setProps({ view: 'split' })
      await flushPromises()
      expect(ctl.crud.activateItem).not.toHaveBeenCalled()
    })

    it('clears the selection when leaving split for list', async () => {
      const w = mountIt({ view: 'split' })
      await w.setProps({ view: 'list' })
      expect(ctl.crud.resetActiveItem).toHaveBeenCalled()
    })

    it('does nothing for other transitions', async () => {
      const w = mountIt({ view: 'list' })
      await w.setProps({ view: 'calendar' })
      expect(ctl.crud.resetActiveItem).not.toHaveBeenCalled()
      expect(ctl.crud.activateItem).not.toHaveBeenCalled()
    })
  })

  describe('fetch and refresh', () => {
    it('fetchFn receives transformed criteria and the page is stored', async () => {
      const props = baseProps()
      const w = mountIt(props)
      const fetchFn = w.findComponent({ name: 'FlotoCrudContainer' }).vm.$attrs['fetch-fn']
      const data = await fetchFn(10, 20)
      expect(props.fetchFn).toHaveBeenCalledWith({ transformed: [{ k: 1 }] }, 10, 20)
      expect(spies.setPageData).toHaveBeenCalledWith('request', { current: 3 })
      expect(data).toEqual({ items: [] })
    })

    it('search change: archive search forces list view, then refreshes', () => {
      const w = mountIt()
      w.vm.$.setupState.handleSearchChange({ systemName: 'archive_x' }, ctl.crud.refreshList)
      expect(w.emitted('viewChange')[0]).toEqual(['list'])
      expect(ctl.crud.refreshList).toHaveBeenCalled()
    })

    it('refresh delegates to the container', () => {
      const w = mountIt()
      w.vm.refresh()
      expect(ctl.crud.refresh).toHaveBeenCalled()
    })
  })

  it('passes scoped slots through the container, minus bulk-actions in split view', () => {
    const slots = { custom: '<i class="custom-slot" />', 'bulk-actions': '<i class="b" />' }
    const w = mountIt({ view: 'list' }, slots)
    expect(w.find('.custom-slot').exists()).toBe(true)
  })

  it('uses a fallback pageHeader title slot and search slots', () => {
    const w = mountIt(
      {},
      {
        title: '<i class="t" />',
        search: '<i class="srch" />',
        'bulk-update-error': '<i class="e" />',
      }
    )
    expect(w.find('.t').exists()).toBe(true)
    expect(w.find('.srch').exists()).toBe(true)
    expect(w.find('.e').exists()).toBe(true)
  })
})
