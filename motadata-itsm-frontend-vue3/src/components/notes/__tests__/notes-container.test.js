import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

const mockGetNoteApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateNoteApi = vi.fn().mockResolvedValue({ id: 1, name: 'Note 1' })
const mockUpdateNoteApi = vi.fn().mockResolvedValue({})
const mockDeleteNoteApi = vi.fn().mockResolvedValue({})

vi.mock('../api', () => ({
  getNoteApi: (...args) => mockGetNoteApi(...args),
  createNoteApi: (...args) => mockCreateNoteApi(...args),
  updateNoteApi: (...args) => mockUpdateNoteApi(...args),
  deleteNoteApi: (...args) => mockDeleteNoteApi(...args),
}))

import NotesContainer from '../notes-container.vue'

const defaultProps = {
  resourceId: 1,
  moduleName: 'request',
}

describe('NotesContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name NoteContainer', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    expect(wrapper.vm.$.type.name || wrapper.vm.$.type.__name).toBe('NoteContainer')
  })

  // --- props ---
  it('accepts disabled prop defaulting to false', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('accepts stickySearch prop defaulting to false', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    expect(wrapper.props('stickySearch')).toBe(false)
  })

  it('accepts offsetTop prop defaulting to 0', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    expect(wrapper.props('offsetTop')).toBe(0)
  })

  // --- tableColumns computed ---
  it('tableColumns has 4 columns when not disabled', () => {
    const wrapper = mount(NotesContainer, {
      props: { ...defaultProps, disabled: false },
    })
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.length).toBe(4)
    expect(state.tableColumns.map((c) => c.key)).toEqual([
      'name',
      'createdBy',
      'description',
      'actions',
    ])
  })

  it('tableColumns has 3 columns when disabled', () => {
    const wrapper = mount(NotesContainer, {
      props: { ...defaultProps, disabled: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.length).toBe(3)
    expect(state.tableColumns.map((c) => c.key)).not.toContain('actions')
  })

  it('actions column has width 5rem', () => {
    const wrapper = mount(NotesContainer, {
      props: { ...defaultProps, disabled: false },
    })
    const state = wrapper.vm.$.setupState
    const actionsCol = state.tableColumns.find((c) => c.key === 'actions')
    expect(actionsCol.width).toBe('5rem')
  })

  // --- defaultNote ---
  it('defaultNote returns empty object', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.defaultNote).toEqual({})
  })

  // --- API wrapper methods ---
  it('getWorkLogs calls getNoteApi with moduleName, resourceId, limit, offset', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 42, moduleName: 'problem' },
    })
    const state = wrapper.vm.$.setupState
    state.getWorkLogs(20, 5)
    expect(mockGetNoteApi).toHaveBeenCalledWith('problem', 42, 20, 5)
  })

  it('addWorkLog calls createNoteApi with spread data', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 10, moduleName: 'change' },
    })
    const state = wrapper.vm.$.setupState
    const data = { name: 'N', description: 'D' }
    state.addWorkLog(data)
    expect(mockCreateNoteApi).toHaveBeenCalledWith('change', 10, { name: 'N', description: 'D' })
  })

  it('updateWorkLog calls updateNoteApi', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.updateWorkLog({ id: 5, name: 'Updated' })
    expect(mockUpdateNoteApi).toHaveBeenCalledWith('request', 1, { id: 5, name: 'Updated' })
  })

  it('removeWorkLog calls deleteNoteApi', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.removeWorkLog({ id: 7 })
    expect(mockDeleteNoteApi).toHaveBeenCalledWith('request', 1, { id: 7 })
  })

  // --- calculateTimeTaken ---
  it('calculateTimeTaken returns 0 when no timeRange', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.calculateTimeTaken({})).toBe(0)
  })

  it('calculateTimeTaken returns 0 when timeRange has no start/end', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.calculateTimeTaken({ timeRange: {} })).toBe(0)
  })

  it('calculateTimeTaken computes hours from millisecond range', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const startTime = 1000000
    const endTime = startTime + 3 * 60 * 60 * 1000 // 3 hours
    const result = state.calculateTimeTaken({ timeRange: { startTime, endTime } })
    expect(result).toContain('3')
  })

  it('calculateTimeTaken rounds up partial hours', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const startTime = 1000000
    const endTime = startTime + 30 * 60 * 1000 // 30 minutes = 0.5 hours → ceil = 1
    const result = state.calculateTimeTaken({ timeRange: { startTime, endTime } })
    expect(result).toContain('1')
  })

  // --- FlotoCrudContainer integration ---
  it('renders FlotoCrudContainer', () => {
    const wrapper = mount(NotesContainer, { props: defaultProps })
    expect(
      wrapper.find('floto-crud-container').exists() ||
        wrapper.html().toLowerCase().includes('flotocrudcontainer') ||
        wrapper.html().toLowerCase().includes('floto-crud-container')
    ).toBe(true)
  })
})
