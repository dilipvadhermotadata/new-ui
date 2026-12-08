import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockDefaultKanbanStatusColumns = vi.fn(() => [])
const mockUpdateModulePreference = vi.fn().mockResolvedValue({})

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    defaultKanbanStatusColumns: { value: mockDefaultKanbanStatusColumns },
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: (...args) => mockUpdateModulePreference(...args),
  }),
}))

import KanbanColumnSelector from '../kanban-column-selector.vue'

const availableColumns = [
  { key: 'open', text: 'Open' },
  { key: 'in_progress', text: 'In Progress' },
  { key: 'closed', text: 'Closed' },
]

const mountComp = (props = {}) =>
  mount(KanbanColumnSelector, {
    props: { availableColumns, moduleName: 'request', ...props },
  })

describe('KanbanColumnSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDefaultKanbanStatusColumns.mockReturnValue([])
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('filteredColumns returns all columns when no searchTerm', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchTerm = ''
    expect(state.filteredColumns).toHaveLength(3)
  })

  it('filteredColumns filters by searchTerm (case-insensitive)', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'open'
    await wrapper.vm.$nextTick()
    expect(state.filteredColumns).toHaveLength(1)
    expect(state.filteredColumns[0].key).toBe('open')
  })

  it('selectedColumns initializes from availableColumns when preference is empty', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    // When defaultKanbanStatusColumns returns [], it selects all
    const keys = state.selectedColumns
    expect(keys).toHaveLength(3)
  })

  it('selectedColumns initializes from preference when available', () => {
    mockDefaultKanbanStatusColumns.mockReturnValue(['open', 'closed'])
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.selectedColumns).toEqual(['open', 'closed'])
  })

  it('handleKanbanColumnChange adds column when checked', async () => {
    mockDefaultKanbanStatusColumns.mockReturnValue(['open'])
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedColumns = ['open']
    state.handleKanbanColumnChange({ key: 'closed' }, true)
    await wrapper.vm.$nextTick()
    expect(state.selectedColumns).toContain('closed')
    expect(state.selectedColumns).toContain('open')
  })

  it('handleKanbanColumnChange removes column when unchecked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedColumns = ['open', 'closed']
    state.handleKanbanColumnChange({ key: 'open' }, false)
    await wrapper.vm.$nextTick()
    expect(state.selectedColumns).not.toContain('open')
    expect(state.selectedColumns).toContain('closed')
  })

  it('handleSelectAll selects all filtered columns when true', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedColumns = []
    state.handleSelectAll(true)
    await wrapper.vm.$nextTick()
    expect(state.selectedColumns).toHaveLength(3)
  })

  it('handleSelectAll deselects all when false', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedColumns = ['open', 'closed']
    state.handleSelectAll(false)
    await wrapper.vm.$nextTick()
    expect(state.selectedColumns).toHaveLength(0)
  })

  it('handleApplyColumnSelection calls updateModulePreference and emits refresh', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedColumns = ['open', 'in_progress']
    // Mock dropdownRef
    state.dropdownRef = { hide: vi.fn() }
    await state.handleApplyColumnSelection()
    expect(mockUpdateModulePreference).toHaveBeenCalledWith({
      moduleName: 'request',
      kanbanStatusColumns: ['open', 'in_progress'],
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleApplyColumnSelection emits refresh without API call when no columns selected', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedColumns = []
    state.dropdownRef = { hide: vi.fn() }
    await state.handleApplyColumnSelection()
    expect(mockUpdateModulePreference).not.toHaveBeenCalled()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })
})
