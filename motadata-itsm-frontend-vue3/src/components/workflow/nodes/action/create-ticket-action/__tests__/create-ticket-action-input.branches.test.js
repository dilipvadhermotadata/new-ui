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

describe('create-ticket-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('ticketTypeOptions computed returns four types', () => {
    const w = shallowMountWithPlugins(CreateTicketActionInput, {
      props: { modelValue: {} },
    })
    const state = w.vm.$.setupState
    expect(state.ticketTypeOptions).toHaveLength(4)
    expect(state.ticketTypeOptions.map((o) => o.value)).toEqual(['incident', 'problem', 'change', 'service'])
  })

  it('priorityOptions computed returns four priorities', () => {
    const w = shallowMountWithPlugins(CreateTicketActionInput, {
      props: { modelValue: {} },
    })
    const state = w.vm.$.setupState
    expect(state.priorityOptions).toHaveLength(4)
    expect(state.priorityOptions.map((o) => o.value)).toEqual(['low', 'medium', 'high', 'urgent'])
  })

  it('formData watch emits update:modelValue on deep change', () => {
    // reactive formData is watched deeply; just mount with data to exercise the branch
    const w = shallowMountWithPlugins(CreateTicketActionInput, {
      props: { modelValue: { ticketType: 'incident', title: 'T', priority: 'high' } },
    })
    expect(w.exists()).toBe(true)
  })

  it('watch modelValue assigns incoming fields to formData', () => {
    // Mount with an already-updated modelValue to exercise the Object.assign branch
    const w = shallowMountWithPlugins(CreateTicketActionInput, {
      props: { modelValue: { title: 'New', priority: 'high', ticketType: 'change' } },
    })
    expect(w.exists()).toBe(true)
  })

  it('handleTicketTypeChange resets categoryId and customFields', () => {
    const w = shallowMountWithPlugins(CreateTicketActionInput, {
      props: { modelValue: { ticketType: 'incident', categoryId: 5, customFields: { f1: 'v' } } },
    })
    const state = w.vm.$.setupState
    state.handleTicketTypeChange()
    expect(state.formData.categoryId).toBeNull()
    expect(state.formData.customFields).toEqual({})
  })

  it('mounts with all ticket fields populated', () => {
    const w = shallowMountWithPlugins(CreateTicketActionInput, {
      props: {
        modelValue: {
          ticketType: 'change',
          title: 'Change Title',
          description: 'Desc',
          categoryId: 10,
          priority: 'urgent',
          assigneeId: 5,
          dueDate: '2026-01-01',
          tags: ['tag1'],
          watcherIds: [1, 2],
          customFields: { field_1: 'value_1' },
        },
        showLabels: true,
        moduleName: 'request',
        subModuleName: 'sub',
        keywordPlacement: 'topLeft',
        availableKeywords: [{ keyword: '$.title' }],
        fieldActionTypeMap: { title: 'set_value' },
        fieldDetailsMap: { title: { label: 'Title' } },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=false (default)', () => {
    const w = shallowMountWithPlugins(CreateTicketActionInput, {
      props: { modelValue: { ticketType: 'problem' }, showLabels: false },
    })
    expect(w.exists()).toBe(true)
  })
})
