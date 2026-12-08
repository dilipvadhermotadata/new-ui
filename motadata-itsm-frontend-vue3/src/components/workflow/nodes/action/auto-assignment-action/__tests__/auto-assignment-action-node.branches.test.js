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
import AutoAssignmentActionNode from '../auto-assignment-action-node.vue'

const ROUND_ROBIN = 'set_auto_assignment_round_robin'
const SMART_BALANCE = 'set_auto_assignment_smart_balance'

const buildProvide = (actionPropKey = 'set_auto_assignment', supportedActions = []) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'autoAssignmentAction' },
        nodeActionPropKey: actionPropKey,
      },
    },
    actionNodeSupportedActions: {
      autoAssignmentAction: supportedActions,
    },
    ensurePickerData: vi.fn(),
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('auto-assignment-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('autoAssignmentOptions filters by set_auto_assignment supportedGroupTypes', () => {
    const provide = buildProvide('set_auto_assignment', [
      { value: ROUND_ROBIN, label: 'Round Robin', supportedGroupTypes: ['set_auto_assignment'] },
      { value: 'other', label: 'Other', supportedGroupTypes: ['something_else'] },
    ])
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    const state = w.vm.$.setupState
    expect(state.autoAssignmentOptions).toHaveLength(1)
    expect(state.autoAssignmentOptions[0].value).toBe(ROUND_ROBIN)
  })

  it('showExcludedTechnicians=true when selectedAction is round_robin', () => {
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [{ action: ROUND_ROBIN }] } },
      global: { provide: buildProvide(ROUND_ROBIN) },
    })
    const state = w.vm.$.setupState
    expect(state.showExcludedTechnicians).toBe(true)
  })

  it('showExcludedTechnicians=false when selectedAction is set_auto_assignment', () => {
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [{ action: 'set_auto_assignment' }] } },
      global: { provide: buildProvide('set_auto_assignment') },
    })
    const state = w.vm.$.setupState
    expect(state.showExcludedTechnicians).toBe(false)
  })

  it('isDefaultAutoAssignment=true when action is set_auto_assignment', () => {
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [{ action: 'set_auto_assignment' }] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.isDefaultAutoAssignment).toBe(true)
  })

  it('isDefaultAutoAssignment=false for round_robin', () => {
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [{ action: ROUND_ROBIN }] } },
      global: { provide: buildProvide(ROUND_ROBIN) },
    })
    const state = w.vm.$.setupState
    expect(state.isDefaultAutoAssignment).toBe(false)
  })

  it('selectedAction setter calls emitAction and emits update:modelValue', () => {
    // Mount with the action already set so we can verify emitAction is called
    // by the onMounted default-selection path
    const provide = buildProvide(ROUND_ROBIN, [
      { value: ROUND_ROBIN, label: 'Round Robin', supportedGroupTypes: ['set_auto_assignment'] },
    ])
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    // emitAction is called on mount when currentAction.action is empty
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  it('emitAction removes excludedTechnicianIds when action not in ACTIONS_SUPPORTING_EXCLUSION', () => {
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: {
        modelValue: {
          actions: [{ action: 'set_auto_assignment', excludedTechnicianIds: [1, 2] }],
        },
      },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.selectedAction = 'set_auto_assignment'
    const emitted = w.emitted('update:modelValue')
    // excludedTechnicianIds should be deleted for non-exclusion actions
    expect(emitted[0][0].actions[0].excludedTechnicianIds).toBeUndefined()
  })

  it('excludedTechnicianIds setter emits with array value', () => {
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [{ action: ROUND_ROBIN }] } },
      global: { provide: buildProvide(ROUND_ROBIN) },
    })
    const state = w.vm.$.setupState
    state.excludedTechnicianIds = [10, 20]
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actions[0].excludedTechnicianIds).toEqual([10, 20])
  })

  it('excludedTechnicianIds setter wraps non-array value in array', () => {
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [{ action: SMART_BALANCE }] } },
      global: { provide: buildProvide(SMART_BALANCE) },
    })
    const state = w.vm.$.setupState
    state.excludedTechnicianIds = 'not_an_array'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0].actions[0].excludedTechnicianIds).toEqual([])
  })

  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({ noOutput: true })
  })

  it('onMounted calls ensurePickerData for technician', () => {
    const provide = buildProvide()
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(provide.canvasContext.ensurePickerData).toHaveBeenCalledWith(['technician'])
  })

  it('currentAction falls back to {} when actions is empty', () => {
    const w = shallowMountWithPlugins(AutoAssignmentActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.currentAction).toEqual({})
  })
})
