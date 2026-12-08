import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, arr) => arr || {}),
  isArchivedQualExist: vi.fn(() => false),
}))

vi.mock('@state/page', () => ({
  usePageComputed: () => ({}),
  usePageMethods: () => ({
    setPageListIds: vi.fn(),
    setPageData: vi.fn(),
  }),
}))

vi.mock('@components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div/>' },
}))

vi.mock('@components/providers/active-technicians-provider.vue', () => ({
  default: { name: 'ActiveTechniciansProvider', template: '<div><slot/></div>' },
}))

vi.mock('@components/providers/suggested-field-value-provider.vue', () => ({
  default: { name: 'SuggestedFieldValuesProvider', template: '<div><slot/></div>' },
}))

vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: { value: false } }),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', AI_SENTIMENT_ANALYSIS: 'ai_sentiment_analysis' },
}))

import ListWithPreviewLayout from '../list-with-preview-layout.vue'

describe('ListWithPreviewLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const fetchFn = vi.fn(() => Promise.resolve({ items: [], total: 0 }))
  const updateFn = vi.fn(() => Promise.resolve({}))

  const defaultProps = {
    moduleName: 'request',
    resourceName: 'Request',
    fetchFn,
    updateFn,
    columns: [{ key: 'name', name: 'Name' }],
    view: 'list',
  }

  const mountComponent = (props = {}) =>
    shallowMount(ListWithPreviewLayout, {
      props: { ...defaultProps, ...props },
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders RequestKanbanView when view is kanban', () => {
    const wrapper = mountComponent({ view: 'kanban' })
    expect(wrapper.findComponent({ name: 'RequestKanbanView' }).exists()).toBe(true)
  })

  it('does not render RequestKanbanView when view is list', () => {
    const wrapper = mountComponent({ view: 'list' })
    expect(wrapper.findComponent({ name: 'RequestKanbanView' }).exists()).toBe(false)
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('moduleName')).toBe('request')
  })

  it('accepts resourceName prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('resourceName')).toBe('Request')
  })

  it('accepts view prop', () => {
    const wrapper = mountComponent({ view: 'split' })
    expect(wrapper.props('view')).toBe('split')
  })

  it('allowSplitView defaults to true', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('allowSplitView')).toBe(true)
  })

  it('allowCalendarView defaults to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('allowCalendarView')).toBe(false)
  })

  it('allowKanbanView defaults to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('allowKanbanView')).toBe(false)
  })

  it('selectable defaults to true', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('selectable')).toBe(true)
  })

  it('fetchImmediate defaults to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('fetchImmediate')).toBe(false)
  })

  it('currentPage is initially 1', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.currentPage).toBe(1)
  })

  it('handleSearchChange emits viewChange to list for archive search', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.handleSearchChange({ systemName: 'archive_view' }, refreshList)
    expect(wrapper.emitted('viewChange')).toBeTruthy()
    expect(wrapper.emitted('viewChange')[0]).toEqual(['list'])
  })

  it('handleSearchChange calls refreshList', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.handleSearchChange({ systemName: 'normal' }, refreshList)
    expect(refreshList).toHaveBeenCalled()
  })

  it('handleItemSelected emits navigate-to-item in list view', () => {
    const wrapper = mountComponent({ view: 'list' })
    wrapper.vm.$.setupState.handleItemSelected({ id: 5 })
    expect(wrapper.emitted('navigate-to-item')).toBeTruthy()
  })

  it('availableScopedSlots is defined', () => {
    const wrapper = mountComponent({ view: 'split' })
    expect(wrapper.vm.$.setupState.availableScopedSlots).toBeDefined()
  })

  it('refresh is exposed as a function', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('refresh calls crudContainerRef.refresh when ref exists', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const refreshFn = vi.fn()
    state.crudContainerRef = { refresh: refreshFn, items: [], activeItem: null }
    wrapper.vm.refresh()
    expect(refreshFn).toHaveBeenCalled()
  })

  it('setItemIds is callable', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(() => state.setItemIds([1, 2, 3])).not.toThrow()
  })
})
