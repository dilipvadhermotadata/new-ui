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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'guid-test') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AskForApprovalActionNode from '../ask-for-approval-action-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('ask-for-approval-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('formData getter returns default when actions[0] has no stages', () => {
    const w = shallowMountWithPlugins(AskForApprovalActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    // getDefaultApprovalData: { subject: '', stages: [getDefaultStage()] }
    expect(state.formData.subject).toBe('')
    expect(Array.isArray(state.formData.stages)).toBe(true)
    expect(state.formData.stages).toHaveLength(1)
  })

  it('formData getter returns data when stages are populated', () => {
    const w = shallowMountWithPlugins(AskForApprovalActionNode, {
      props: {
        modelValue: {
          actions: [
            {
              subject: 'Approval required',
              stages: [{ guid: 'g1', approvalType: 'unanimous', users: [] }],
            },
          ],
        },
      },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.formData.subject).toBe('Approval required')
    expect(state.formData.stages).toHaveLength(1)
  })

  it('formData getter returns default when modelValue.actions is undefined', () => {
    const w = shallowMountWithPlugins(AskForApprovalActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.formData).toBeDefined()
  })

  it('formData setter emits update:modelValue with ManualApprovalAction', () => {
    const w = shallowMountWithPlugins(AskForApprovalActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.formData = { subject: 'New', stages: [] }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actionType).toBe('ManualApprovalAction')
    expect(emitted[0][0].actions[0].actionType).toBe('manual_approval')
  })

  it('onMounted emits output-change with approval record', () => {
    const w = shallowMountWithPlugins(AskForApprovalActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'approval', type: 'record' })
  })

  it('mounts with modelValue having no actions key at all', () => {
    const w = shallowMountWithPlugins(AskForApprovalActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
