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
vi.mock('@utils/id', () => {
  let counter = 0
  return { generateId: vi.fn(() => `guid-${++counter}`) }
})
vi.mock('../ask-for-approval-stages.vue', () => ({
  default: { name: 'AskForApprovalStages', template: '<div />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AskForApprovalActionNode from '../ask-for-approval-action-node.vue'

const mountWith = (modelValue = {}) =>
  shallowMountWithPlugins(AskForApprovalActionNode, {
    props: { modelValue },
  })

describe('ask-for-approval-action-node.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData getter: no stages → default ---
  it('formData getter returns default when no actions', () => {
    const w = mountWith({})
    const fd = w.vm.$.setupState.formData
    expect(fd).toHaveProperty('stages')
    expect(Array.isArray(fd.stages)).toBe(true)
    expect(fd.stages.length).toBeGreaterThan(0)
    expect(fd.subject).toBe('')
  })

  it('formData getter returns default when actions is empty array', () => {
    const w = mountWith({ actions: [] })
    const fd = w.vm.$.setupState.formData
    expect(fd.stages.length).toBeGreaterThan(0)
  })

  it('formData getter returns default when actions[0] has no stages', () => {
    const w = mountWith({ actions: [{ subject: 'Hi', stages: [] }] })
    const fd = w.vm.$.setupState.formData
    // stages.length===0 triggers default
    expect(fd.stages.length).toBeGreaterThan(0)
  })

  it('formData getter returns default when actions[0] has undefined stages', () => {
    const w = mountWith({ actions: [{}] })
    const fd = w.vm.$.setupState.formData
    expect(fd).toHaveProperty('stages')
  })

  // --- formData getter: with stages ---
  it('formData getter returns actionData when stages exist', () => {
    const w = mountWith({
      actions: [
        {
          subject: 'Approval',
          stages: [{ guid: 'g1', approvalType: 'unanimous', users: [], technicianGroups: [], requesterGroups: [] }],
        },
      ],
    })
    const fd = w.vm.$.setupState.formData
    expect(fd.subject).toBe('Approval')
    expect(fd.stages).toHaveLength(1)
  })

  // --- formData setter ---
  it('formData setter emits update:modelValue with ManualApprovalAction shape', () => {
    const w = mountWith({ actions: [{}] })
    w.vm.$.setupState.formData = {
      subject: 'Test',
      stages: [{ guid: 'g1', approvalType: 'unanimous' }],
    }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('ManualApprovalAction')
    expect(payload.actions[0].actionType).toBe('manual_approval')
    expect(payload.actions[0].subject).toBe('Test')
  })

  it('formData setter preserves all stage data in actions', () => {
    const w = mountWith({ actions: [{}] })
    const stages = [{ guid: 'g1', approvalType: 'majority', users: [1] }]
    w.vm.$.setupState.formData = { subject: 'S', stages }
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actions[0].stages).toEqual(stages)
  })

  // --- onMounted: output-change ---
  it('onMounted emits output-change with model=approval and type=record', () => {
    const w = mountWith({ actions: [{}] })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'approval', type: 'record' })
  })

  // --- getDefaultStage (named export) ---
  it('formData default stage has all required fields', () => {
    const w = mountWith({})
    const fd = w.vm.$.setupState.formData
    const stage = fd.stages[0]
    expect(stage).toHaveProperty('guid')
    expect(stage).toHaveProperty('approvalType', 'unanimous')
    expect(stage).toHaveProperty('users')
    expect(stage).toHaveProperty('technicianGroups')
    expect(stage).toHaveProperty('requesterGroups')
  })

  // --- modelValue?.actions?.[0] optional chaining ---
  it('handles undefined modelValue gracefully', () => {
    // modelValue is required but test optional chaining path with null-ish actions
    const w = mountWith({ actions: undefined })
    expect(w.exists()).toBe(true)
    const fd = w.vm.$.setupState.formData
    expect(fd).toHaveProperty('stages')
  })
})
