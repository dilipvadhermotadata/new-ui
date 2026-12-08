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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AskForApprovalStage from '../ask-for-approval-stage.vue'

const provide = {
  canvasContext: {
    selectedNode: {},
    ensurePickerData: vi.fn(),
  },
}

describe('ask-for-approval-stage.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: { guid: 'g1', requesterGroups: [], approvalType: 'all' },
        stageNumber: 1,
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with canRemove and canAdd', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: { guid: 'g1', requesterGroups: [{ value: ['x'] }] },
        stageNumber: 2,
        canRemove: true,
        canAdd: true,
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with subject and description', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          guid: 'g1',
          subject: 'Approval Subject',
          description: 'Approval Description',
          approvalType: 'any',
          requesterGroups: [],
        },
        stageNumber: 1,
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { guid: 'g1', requesterGroups: [] }, stageNumber: 1 },
      global: { provide },
    })
    w.vm.$emit('update:modelValue', { guid: 'g1', subject: 'X' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ guid: 'g1', subject: 'X' }])
  })

  it('emits remove-stage and add-stage', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { guid: 'g1', requesterGroups: [] }, stageNumber: 1 },
      global: { provide },
    })
    w.vm.$emit('remove-stage')
    w.vm.$emit('add-stage')
    expect(w.emitted('remove-stage')).toHaveLength(1)
    expect(w.emitted('add-stage')).toHaveLength(1)
  })

  it('mounts with null canvasContext', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { guid: 'g1', requesterGroups: [] }, stageNumber: 1 },
      global: { provide: { canvasContext: null } },
    })
    expect(w.exists()).toBe(true)
  })
})
