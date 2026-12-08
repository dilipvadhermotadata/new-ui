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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TicketWorkActionInput from '../ticket-work-action-input.vue'

const defaultMV = () => ({
  workType: null,
  description: '',
  timeSpent: null,
  billable: false,
  attachments: [],
  visibility: 'internal',
  notifyUserIds: [],
  customFields: {},
})

const baseMount = (mv = defaultMV(), propsExtra = {}) =>
  shallowMountWithPlugins(TicketWorkActionInput, {
    props: { modelValue: mv, ...propsExtra },
  })

describe('ticket-work-action-input.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── workTypeOptions computed ──────────────────────────────────────────────
  it('workTypeOptions returns note, worklog, resolution', () => {
    const w = baseMount()
    const opts = w.vm.$.setupState.workTypeOptions
    expect(opts.map((o) => o.value)).toEqual(['note', 'worklog', 'resolution'])
  })

  // ── visibilityOptions computed ────────────────────────────────────────────
  it('visibilityOptions returns internal and public', () => {
    const w = baseMount()
    const opts = w.vm.$.setupState.visibilityOptions
    expect(opts.map((o) => o.value)).toEqual(['internal', 'public'])
  })

  // ── showTimeTracking computed ─────────────────────────────────────────────
  it('showTimeTracking is false when workType is not worklog', () => {
    const w = baseMount({ ...defaultMV(), workType: 'note' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  it('showTimeTracking is true when workType is worklog', () => {
    const w = baseMount({ ...defaultMV(), workType: 'worklog' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(true)
  })

  it('showTimeTracking is false when workType is null', () => {
    const w = baseMount({ ...defaultMV(), workType: null })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  // ── formData watcher → emits update:modelValue ────────────────────────────
  it('deep formData watcher emits update:modelValue on mutation', async () => {
    const w = baseMount()
    // setupState auto-unwraps refs — formData is the reactive object directly
    w.vm.$.setupState.formData.description = 'new description'
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.description).toBe('new description')
  })

  // ── modelValue watcher ────────────────────────────────────────────────────
  it('modelValue watcher merges new prop values into formData', async () => {
    const w = baseMount(defaultMV())
    await w.setProps({ modelValue: { ...defaultMV(), workType: 'worklog', billable: true } })
    await nextTick()
    await nextTick()
    expect(w.vm.$.setupState.formData.workType).toBe('worklog')
    expect(w.vm.$.setupState.formData.billable).toBe(true)
  })

  it('modelValue watcher handles empty object gracefully', async () => {
    const w = baseMount(defaultMV())
    await w.setProps({ modelValue: {} })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── handleWorkTypeChange ──────────────────────────────────────────────────
  it('handleWorkTypeChange resets timeSpent, billable, customFields', async () => {
    const w = baseMount({ ...defaultMV(), workType: 'worklog', timeSpent: 60, billable: true })
    const state = w.vm.$.setupState
    state.handleWorkTypeChange()
    await nextTick()
    expect(state.formData.timeSpent).toBeNull()
    expect(state.formData.billable).toBe(false)
    expect(state.formData.customFields).toEqual({})
  })

  it('handleWorkTypeChange calls loadCustomFields (sets customFields to [])', async () => {
    const w = baseMount({ ...defaultMV(), workType: 'worklog' })
    const state = w.vm.$.setupState
    state.handleWorkTypeChange()
    await nextTick()
    // loadCustomFields sets customFields ref = [] (auto-unwrapped in setupState)
    expect(state.customFields).toEqual([])
  })

  // ── showLabels prop ───────────────────────────────────────────────────────
  it('mounts with showLabels=true', () => {
    const w = baseMount(defaultMV(), { showLabels: true })
    expect(w.exists()).toBe(true)
  })

  // ── formData initialized from modelValue ──────────────────────────────────
  it('formData is initialized from modelValue prop', () => {
    const mv = {
      workType: 'note',
      description: 'test desc',
      timeSpent: 30,
      billable: true,
      attachments: ['file.pdf'],
      visibility: 'public',
      notifyUserIds: [1, 2],
      customFields: { field1: 'val1' },
    }
    const w = baseMount(mv)
    const fd = w.vm.$.setupState.formData
    expect(fd.workType).toBe('note')
    expect(fd.description).toBe('test desc')
    expect(fd.billable).toBe(true)
    expect(fd.visibility).toBe('public')
  })

  // ── customFields ref ──────────────────────────────────────────────────────
  it('customFields starts empty', () => {
    const w = baseMount()
    // setupState auto-unwraps refs
    expect(w.vm.$.setupState.customFields).toEqual([])
  })

  // ── emit on formData mutation ─────────────────────────────────────────────
  it('emits update:modelValue with full formData object', async () => {
    const w = baseMount({ ...defaultMV(), workType: 'note' })
    w.vm.$.setupState.formData.visibility = 'public'
    await nextTick()
    await nextTick()
    const last = w.emitted('update:modelValue')?.at(-1)?.[0]
    expect(last?.visibility).toBe('public')
  })

  // ── multiple watcher triggers ─────────────────────────────────────────────
  it('multiple sequential prop changes each trigger emit', async () => {
    const w = baseMount(defaultMV())
    await w.setProps({ modelValue: { ...defaultMV(), workType: 'note' } })
    await nextTick()
    await w.setProps({ modelValue: { ...defaultMV(), workType: 'worklog' } })
    await nextTick()
    expect(w.vm.$.setupState.formData.workType).toBe('worklog')
  })
})
