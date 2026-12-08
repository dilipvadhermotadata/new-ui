import { describe, it, expect, vi, beforeEach, nextTick } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateTicketActionInput from '../create-ticket-action-input.vue'

function mount(modelValue = {}, extraProps = {}) {
  return shallowMountWithPlugins(CreateTicketActionInput, {
    props: { modelValue, ...extraProps },
  })
}

describe('create-ticket-action-input.vue — ultimate coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with fully populated modelValue', () => {
    const w = mount({
      ticketType: 'incident',
      title: 'My Ticket',
      description: 'desc',
      categoryId: 5,
      priority: 'high',
      assigneeId: 3,
      dueDate: '2026-01-01',
      tags: ['tag1'],
      watcherIds: [2],
      customFields: { cf1: 'val' },
    })
    expect(w.exists()).toBe(true)
  })

  it('ticketTypeOptions returns all 4 types', () => {
    const w = mount()
    const opts = w.vm.$.setupState.ticketTypeOptions
    expect(opts).toHaveLength(4)
    expect(opts.map((o) => o.value)).toEqual(['incident', 'problem', 'change', 'service'])
  })

  it('priorityOptions returns all 4 priorities', () => {
    const w = mount()
    const opts = w.vm.$.setupState.priorityOptions
    expect(opts).toHaveLength(4)
    expect(opts.map((o) => o.value)).toEqual(['low', 'medium', 'high', 'urgent'])
  })

  it('handleTicketTypeChange resets categoryId and customFields', () => {
    const w = mount({ ticketType: 'incident', categoryId: 5, customFields: { f1: 'v' } })
    const state = w.vm.$.setupState
    state.formData.categoryId = 10
    state.formData.customFields = { x: 'y' }
    state.handleTicketTypeChange()
    expect(state.formData.categoryId).toBeNull()
    expect(state.formData.customFields).toEqual({})
  })

  it('handleTicketTypeChange called multiple times keeps resetting', () => {
    const w = mount({ ticketType: 'problem' })
    const state = w.vm.$.setupState
    state.handleTicketTypeChange()
    state.handleTicketTypeChange()
    expect(state.formData.categoryId).toBeNull()
    expect(state.formData.customFields).toEqual({})
  })

  it('renders with showLabels=true', () => {
    const w = mount({}, { showLabels: true })
    expect(w.exists()).toBe(true)
  })

  it('renders with all optional props', () => {
    const w = mount({}, {
      showLabels: true,
      availableKeywords: [{ keyword: '$.requester' }],
      moduleName: 'incident',
      subModuleName: 'sub',
      keywordPlacement: 'topRight',
      fieldActionTypeMap: { title: 'text' },
      fieldDetailsMap: { title: { label: 'Title' } },
    })
    expect(w.exists()).toBe(true)
  })

  it('formData initializes from modelValue with all fields', () => {
    const w = mount({
      ticketType: 'service',
      title: 'T',
      priority: 'low',
      assigneeId: 7,
      tags: ['a', 'b'],
      watcherIds: [1, 2, 3],
    })
    const state = w.vm.$.setupState
    expect(state.formData.ticketType).toBe('service')
    expect(state.formData.priority).toBe('low')
    expect(state.formData.assigneeId).toBe(7)
    expect(state.formData.tags).toEqual(['a', 'b'])
  })

  it('categoryOptions is an empty array', () => {
    const w = mount()
    expect(w.vm.$.setupState.categoryOptions).toEqual([])
  })

  it('customFields is an empty array', () => {
    const w = mount()
    expect(w.vm.$.setupState.customFields).toEqual([])
  })

})
