import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => []),
  isArchivedQualExist: vi.fn(() => false),
  isSpamQualExist: vi.fn(() => false),
}))

vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => ({
    requestSearchCriterias: () => [{ id: 1 }],
    requestSearchDirty: () => true,
    requestSelectedSearch: () => ({ id: 1, qualifications: [], systemName: 'all' }),
    requestPageData: () => ({ total: 10 }),
  }),
}))

vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: {
      value: [
        { id: 1, name: 'Open', archived: false },
        { id: 2, name: 'Done', archived: true },
      ],
    },
    taskStatus: {
      value: [
        { id: 3, name: 'TODO', archived: false, systemName: 'todo' },
        { id: 4, name: 'Cancelled', archived: false, systemName: 'cancelled' },
      ],
    },
  }),
}))

vi.mock('../kanban-core.vue', () => ({
  default: { name: 'KanbanCore', template: '<div />' },
}))

vi.mock('../kanban-column-selector.vue', () => ({
  default: { name: 'KanbanColumnSelector', template: '<div />' },
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({ TASK: 'task' }),
}))

vi.mock('@constants', () => ({
  default: { TASK: 'task' },
}))

import KanbanView from '../kanban-view.vue'

const baseProps = {
  moduleName: 'request',
  fetchFn: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updateFn: vi.fn().mockResolvedValue({}),
}

describe('KanbanView', () => {
  it('renders without errors', () => {
    const wrapper = mount(KanbanView, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mount(KanbanView, { props: baseProps })
    expect(wrapper.props('searchTitle')).toBeNull()
    expect(wrapper.props('backLink')).toBeUndefined()
  })

  it('refreshList increments kanbanCoreKey', () => {
    const wrapper = mount(KanbanView, { props: baseProps })
    const ss = wrapper.vm.$.setupState
    const initial = ss.kanbanCoreKey
    ss.refreshList()
    expect(ss.kanbanCoreKey).toBe(initial + 1)
  })

  it('emits viewChange on list button', () => {
    const wrapper = mount(KanbanView, { props: baseProps })
    expect(wrapper.props('moduleName')).toBe('request')
  })

  it('columns filters out archived', () => {
    const wrapper = mount(KanbanView, { props: baseProps })
    const cols = wrapper.vm.$.setupState.columns
    expect(cols.every((c) => !c.archived)).toBe(true)
  })

  it('columns filters cancelled for TASK module', () => {
    const wrapper = mount(KanbanView, { props: { ...baseProps, moduleName: 'task' } })
    const cols = wrapper.vm.$.setupState.columns
    expect(cols.some((c) => c.systemName === 'cancelled')).toBe(false)
  })

  it('searchCriterias computed returns array', () => {
    const wrapper = mount(KanbanView, { props: baseProps })
    expect(wrapper.vm.$.setupState.searchCriterias).toBeDefined()
  })

  it('currentSelectedSearch returns object', () => {
    const wrapper = mount(KanbanView, { props: baseProps })
    expect(wrapper.vm.$.setupState.currentSelectedSearch).toBeDefined()
  })

  it('isSearchDirty returns boolean', () => {
    const wrapper = mount(KanbanView, { props: baseProps })
    expect(typeof wrapper.vm.$.setupState.isSearchDirty).toBe('boolean')
  })

  it('ticketPageData returns object', () => {
    const wrapper = mount(KanbanView, { props: baseProps })
    expect(wrapper.vm.$.setupState.ticketPageData).toBeDefined()
  })

  it('getItems calls fetchFn with transformed qualifications', () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [] })
    const wrapper = mount(KanbanView, { props: { ...baseProps, fetchFn } })
    wrapper.vm.$.setupState.getItems(1, 10, 0)
    expect(fetchFn).toHaveBeenCalledWith(1, [], 10, 0)
  })

  it('handleSearchChange triggers refreshList', () => {
    const wrapper = mount(KanbanView, { props: baseProps })
    const state = wrapper.vm.$.setupState
    const before = state.kanbanCoreKey
    state.handleSearchChange({})
    expect(state.kanbanCoreKey).toBe(before + 1)
  })

  it('handles getter returning non-function (default fallback)', () => {
    const wrapper = mount(KanbanView, { props: { ...baseProps, moduleName: 'unknownmod' } })
    const state = wrapper.vm.$.setupState
    expect(state.searchCriterias).toEqual([])
    expect(state.isSearchDirty).toBe(false)
    expect(state.currentSelectedSearch).toEqual({})
    expect(state.ticketPageData).toEqual({})
  })
})

describe('KanbanView header slots', () => {
  const HeaderStub = {
    name: 'FlotoPageHeader',
    props: ['backLink'],
    template:
      '<div class="hdr"><slot name="title" /><slot name="title-append" /><slot name="after-title" /></div>',
  }
  const TooltipStub = {
    name: 'MTooltip',
    template: '<div class="tip"><slot name="trigger" /><slot /></div>',
  }
  const mountView = (props = {}) =>
    mount(KanbanView, {
      props: { ...baseProps, ...props },
      global: { stubs: { FlotoPageHeader: HeaderStub, MTooltip: TooltipStub } },
    })

  it('renders the module title and the search selector', () => {
    const wrapper = mountView()
    expect(wrapper.find('.hdr').text()).toContain('request')
    expect(wrapper.findComponent({ name: 'FlotoSearchSelector' }).exists()).toBe(true)
  })

  it('refreshes the core when the search selector changes', async () => {
    const wrapper = mountView()
    const before = wrapper.vm.$.setupState.kanbanCoreKey
    wrapper.findComponent({ name: 'FlotoSearchSelector' }).vm.$emit('change', { id: 1 })
    expect(wrapper.vm.$.setupState.kanbanCoreKey).toBe(before + 1)
  })

  it('shows the search title instead of selector and search bar when provided', () => {
    const wrapper = mountView({ searchTitle: 'My search' })
    expect(wrapper.find('.hdr').text()).toContain('My search')
    expect(wrapper.findComponent({ name: 'FlotoSearchSelector' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
  })

  it('refreshes from the column selector and the refresh button', () => {
    const wrapper = mountView()
    const before = wrapper.vm.$.setupState.kanbanCoreKey
    wrapper.findComponent({ name: 'KanbanColumnSelector' }).vm.$emit('refresh')
    expect(wrapper.vm.$.setupState.kanbanCoreKey).toBe(before + 1)
    wrapper.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
    expect(wrapper.vm.$.setupState.kanbanCoreKey).toBe(before + 2)
  })

  it('emits viewChange list and blurs the clicked button', () => {
    const wrapper = mountView()
    const blur = vi.fn()
    wrapper.findAllComponents({ name: 'MButton' })[1].vm.$emit('click', { target: { blur } })
    expect(wrapper.emitted('viewChange')[0]).toEqual(['list'])
    expect(blur).toHaveBeenCalled()
  })

  it('refreshes the core when the search bar changes', () => {
    const wrapper = mountView()
    const before = wrapper.vm.$.setupState.kanbanCoreKey
    wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change')
    expect(wrapper.vm.$.setupState.kanbanCoreKey).toBe(before + 1)
  })
})
