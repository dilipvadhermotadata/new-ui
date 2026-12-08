import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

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
import TicketWorkActionInput from '../ticket-work-action-input.vue'

const defaultMV = (overrides = {}) => ({
  workType: null,
  description: '',
  timeSpent: null,
  billable: false,
  attachments: [],
  visibility: 'internal',
  notifyUserIds: [],
  customFields: {},
  ...overrides,
})

const baseMount = (mvOverrides = {}, propOverrides = {}) =>
  shallowMountWithPlugins(TicketWorkActionInput, {
    props: { modelValue: defaultMV(mvOverrides), ...propOverrides },
  })

describe('ticket-work-action-input.vue (gap fill)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- workTypeOptions computed ---

  it('workTypeOptions returns 3 options: note, worklog, resolution', () => {
    const w = baseMount()
    const opts = w.vm.$.setupState.workTypeOptions
    expect(opts).toHaveLength(3)
    expect(opts.map((o) => o.value)).toEqual(['note', 'worklog', 'resolution'])
  })

  it('workTypeOptions labels use t() translation', () => {
    const w = baseMount()
    const opts = w.vm.$.setupState.workTypeOptions
    // t() returns key as-is in mock
    expect(opts[0].label).toBe('note')
    expect(opts[1].label).toBe('worklog')
    expect(opts[2].label).toBe('resolution')
  })

  // --- visibilityOptions computed ---

  it('visibilityOptions returns 2 options: internal, public', () => {
    const w = baseMount()
    const opts = w.vm.$.setupState.visibilityOptions
    expect(opts).toHaveLength(2)
    expect(opts.map((o) => o.value)).toEqual(['internal', 'public'])
  })

  it('visibilityOptions labels use t() translation', () => {
    const w = baseMount()
    const opts = w.vm.$.setupState.visibilityOptions
    expect(opts[0].label).toBe('internal')
    expect(opts[1].label).toBe('public')
  })

  // --- showTimeTracking computed ---

  it('showTimeTracking is false when workType is null', () => {
    const w = baseMount({ workType: null })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  it('showTimeTracking is false when workType is note', () => {
    const w = baseMount({ workType: 'note' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  it('showTimeTracking is true when workType is worklog', () => {
    const w = baseMount({ workType: 'worklog' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(true)
  })

  it('showTimeTracking is false when workType is resolution', () => {
    const w = baseMount({ workType: 'resolution' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  // --- formData watcher emits update:modelValue ---

  it('formData watcher emits update:modelValue when formData changes', async () => {
    const w = baseMount({ workType: null })
    w.vm.$.setupState.formData.workType = 'note'
    await nextTick()
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].workType).toBe('note')
  })

  it('formData watcher emits with updated description', async () => {
    const w = baseMount({ description: '' })
    w.vm.$.setupState.formData.description = 'test desc'
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].description).toBe('test desc')
  })

  // --- modelValue watcher updates formData ---

  it('modelValue watcher merges new modelValue into formData', async () => {
    const w = baseMount({ workType: null })
    await w.setProps({ modelValue: defaultMV({ workType: 'worklog', billable: true }) })
    await nextTick()
    expect(w.vm.$.setupState.formData.workType).toBe('worklog')
    expect(w.vm.$.setupState.formData.billable).toBe(true)
  })

  it('modelValue watcher handles null/undefined modelValue gracefully', async () => {
    const w = baseMount()
    await w.setProps({ modelValue: {} })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  // --- loadCustomFields ---

  it('loadCustomFields sets customFields ref to empty array', async () => {
    const w = baseMount()
    const state = w.vm.$.setupState
    await state.loadCustomFields()
    expect(state.customFields).toEqual([])
  })

  // --- handleWorkTypeChange ---

  it('handleWorkTypeChange resets timeSpent to null', async () => {
    const w = baseMount({ workType: 'worklog', timeSpent: 60 })
    w.vm.$.setupState.handleWorkTypeChange()
    await nextTick()
    expect(w.vm.$.setupState.formData.timeSpent).toBeNull()
  })

  it('handleWorkTypeChange resets billable to false', async () => {
    const w = baseMount({ workType: 'worklog', billable: true })
    w.vm.$.setupState.handleWorkTypeChange()
    await nextTick()
    expect(w.vm.$.setupState.formData.billable).toBe(false)
  })

  it('handleWorkTypeChange resets customFields to empty object', async () => {
    const w = baseMount({ customFields: { f1: 'v' } })
    w.vm.$.setupState.handleWorkTypeChange()
    await nextTick()
    expect(w.vm.$.setupState.formData.customFields).toEqual({})
  })

  it('handleWorkTypeChange calls loadCustomFields (customFields becomes [])', async () => {
    const w = baseMount()
    w.vm.$.setupState.handleWorkTypeChange()
    await nextTick()
    expect(w.vm.$.setupState.customFields).toEqual([])
  })

  // --- prop combinations ---

  it('mounts with showLabels=true', () => {
    const w = baseMount({}, { showLabels: true })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all prop overrides', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: {
        modelValue: defaultMV({ workType: 'worklog' }),
        showLabels: true,
        moduleName: 'request',
        subModuleName: '',
        keywordPlacement: 'top',
        fieldActionTypeMap: { timeSpent: 'set' },
        fieldDetailsMap: { timeSpent: {} },
        availableKeywords: [{ keyword: '$.requestId' }],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with customFields populated', () => {
    const w = baseMount({ customFields: { cf1: 'abc' } })
    expect(w.vm.$.setupState.formData.customFields.cf1).toBe('abc')
  })
})
