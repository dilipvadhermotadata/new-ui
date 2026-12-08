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
import TicketWorkActionInput from '../ticket-work-action-input.vue'

function mount(modelValue = {}, extraProps = {}) {
  return shallowMountWithPlugins(TicketWorkActionInput, {
    props: { modelValue, ...extraProps },
  })
}

describe('ticket-work-action-input.vue — ultimate coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    expect(mount().exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = mount({
      workType: 'worklog',
      description: 'Fixed the issue',
      timeSpent: 60,
      billable: true,
      attachments: [],
      visibility: 'public',
      notifyUserIds: [1, 2],
      customFields: { cf1: 'val' },
    })
    expect(w.exists()).toBe(true)
  })

  it('workTypeOptions returns 3 options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.workTypeOptions
    expect(opts).toHaveLength(3)
    expect(opts.map((o) => o.value)).toEqual(['note', 'worklog', 'resolution'])
  })

  it('visibilityOptions returns internal and public', () => {
    const w = mount()
    const opts = w.vm.$.setupState.visibilityOptions
    expect(opts).toHaveLength(2)
    expect(opts.map((o) => o.value)).toEqual(['internal', 'public'])
  })

  it('showTimeTracking is true when workType=worklog', () => {
    const w = mount({ workType: 'worklog' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(true)
  })

  it('showTimeTracking is false when workType=note', () => {
    const w = mount({ workType: 'note' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  it('showTimeTracking is false when workType=resolution', () => {
    const w = mount({ workType: 'resolution' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  it('customFields is empty ref array', () => {
    const w = mount()
    expect(Array.isArray(w.vm.$.setupState.customFields)).toBe(true)
  })

  it('mounts with showLabels=true', () => {
    expect(mount({}, { showLabels: true }).exists()).toBe(true)
  })

  it('mounts with availableKeywords', () => {
    const w = mount({}, { availableKeywords: [{ keyword: '$.requester' }] })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all optional props', () => {
    const w = mount(
      {},
      {
        showLabels: true,
        availableKeywords: [{ keyword: '$.req' }],
        moduleName: 'request',
        subModuleName: 'sub',
        keywordPlacement: 'bottom',
        fieldActionTypeMap: {},
        fieldDetailsMap: {},
      }
    )
    expect(w.exists()).toBe(true)
  })

  it('formData initializes visibility as internal by default', () => {
    const w = mount()
    expect(w.vm.$.setupState.formData.visibility).toBe('internal')
  })
})
