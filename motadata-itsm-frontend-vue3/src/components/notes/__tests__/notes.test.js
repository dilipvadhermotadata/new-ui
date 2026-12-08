import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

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
import NoteForm from '../note-form.vue'

describe('NoteForm', () => {
  it('renders without errors', () => {
    const wrapper = mount(NoteForm, {
      props: { formData: { name: '', description: '' } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with form data', () => {
    const wrapper = mount(NoteForm, {
      props: { formData: { name: 'Test Note', description: 'Test description' } },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

describe('NotesContainer', () => {
  it('renders without errors', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 1, moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has 4 columns when not disabled', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 1, moduleName: 'request', disabled: false },
    })
    const state = wrapper.vm.$.setupState
    const cols = state.tableColumns
    expect(cols.length).toBe(4)
    const keys = cols.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('createdBy')
    expect(keys).toContain('description')
    expect(keys).toContain('actions')
  })

  it('tableColumns has 3 columns when disabled', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 1, moduleName: 'request', disabled: true },
    })
    const state = wrapper.vm.$.setupState
    const cols = state.tableColumns
    expect(cols.length).toBe(3)
    const keys = cols.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('defaultNote returns empty object', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 1, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.defaultNote).toEqual({})
  })

  it('getWorkLogs calls getNoteApi with correct args', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 42, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.getWorkLogs(10, 0)
    expect(mockGetNoteApi).toHaveBeenCalledWith('request', 42, 10, 0)
  })

  it('addWorkLog calls createNoteApi with data', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 42, moduleName: 'problem' },
    })
    const state = wrapper.vm.$.setupState
    state.addWorkLog({ name: 'Note', description: 'Desc' })
    expect(mockCreateNoteApi).toHaveBeenCalledWith('problem', 42, {
      name: 'Note',
      description: 'Desc',
    })
  })

  it('updateWorkLog calls updateNoteApi with data', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 42, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.updateWorkLog({ id: 1, name: 'Updated' })
    expect(mockUpdateNoteApi).toHaveBeenCalledWith('request', 42, { id: 1, name: 'Updated' })
  })

  it('removeWorkLog calls deleteNoteApi with data', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 42, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.removeWorkLog({ id: 1 })
    expect(mockDeleteNoteApi).toHaveBeenCalledWith('request', 42, { id: 1 })
  })

  it('calculateTimeTaken returns 0 when no timeRange', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 1, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.calculateTimeTaken({})).toBe(0)
  })

  it('calculateTimeTaken returns 0 when timeRange has no start/end', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 1, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.calculateTimeTaken({ timeRange: {} })).toBe(0)
  })

  it('calculateTimeTaken computes hours from time range', () => {
    const wrapper = mount(NotesContainer, {
      props: { resourceId: 1, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const startTime = 1000000
    const endTime = startTime + 2 * 60 * 60 * 1000 // 2 hours later
    const result = state.calculateTimeTaken({ timeRange: { startTime, endTime } })
    expect(result).toContain('2')
  })
})
