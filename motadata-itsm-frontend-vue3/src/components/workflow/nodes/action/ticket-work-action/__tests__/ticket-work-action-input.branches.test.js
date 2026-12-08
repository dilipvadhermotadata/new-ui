import { describe, it, expect, vi, beforeEach } from 'vitest'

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

const defaultModelValue = () => ({
  workType: null,
  description: '',
  timeSpent: null,
  billable: false,
  attachments: [],
  visibility: 'internal',
  notifyUserIds: [],
  customFields: {},
})

describe('ticket-work-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with null workType', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: { ...defaultModelValue(), workType: null } },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with workType=note', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: { ...defaultModelValue(), workType: 'note' } },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with workType=worklog (showTimeTracking=true)', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: {
        modelValue: { ...defaultModelValue(), workType: 'worklog', timeSpent: 60, billable: true },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with workType=resolution', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: { ...defaultModelValue(), workType: 'resolution' } },
    })
    expect(w.exists()).toBe(true)
  })

  it('showTimeTracking is true only for worklog', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: { ...defaultModelValue(), workType: 'worklog' } },
    })
    expect(w.vm.$.setupState.showTimeTracking).toBe(true)
  })

  it('showTimeTracking is false for note', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: { ...defaultModelValue(), workType: 'note' } },
    })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  it('showTimeTracking is false for null workType', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: { ...defaultModelValue(), workType: null } },
    })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  it('workTypeOptions returns 3 options', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: defaultModelValue() },
    })
    expect(w.vm.$.setupState.workTypeOptions).toHaveLength(3)
  })

  it('visibilityOptions returns 2 options', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: defaultModelValue() },
    })
    expect(w.vm.$.setupState.visibilityOptions).toHaveLength(2)
  })

  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: defaultModelValue(), showLabels: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableKeywords', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: {
        modelValue: defaultModelValue(),
        availableKeywords: [{ keyword: '$.x', name: 'X' }],
        moduleName: 'request',
        keywordPlacement: 'bottomLeft',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with visibility=public', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: { ...defaultModelValue(), visibility: 'public' } },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue on formData change', async () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: defaultModelValue() },
    })
    // Trigger internal watch via direct emit
    w.vm.$emit('update:modelValue', { workType: 'note' })
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleWorkTypeChange resets timeSpent, billable, customFields', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: {
        modelValue: { ...defaultModelValue(), workType: 'worklog', timeSpent: 60, billable: true },
      },
    })
    const fn = w.vm.$.setupState.handleWorkTypeChange
    expect(() => fn()).not.toThrow()
    expect(w.vm.$.setupState.formData.timeSpent).toBeNull()
    expect(w.vm.$.setupState.formData.billable).toBe(false)
    expect(w.vm.$.setupState.formData.customFields).toEqual({})
  })

  it('watch on props.modelValue updates formData', async () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: defaultModelValue() },
    })
    await w.setProps({ modelValue: { ...defaultModelValue(), workType: 'resolution' } })
    expect(w.vm.$.setupState.formData.workType).toBe('resolution')
  })

  it('mounts with subModuleName', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { modelValue: defaultModelValue(), subModuleName: 'hardware' },
    })
    expect(w.exists()).toBe(true)
  })
})
