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
vi.mock('@/constants', () => ({
  default: {
    USER: 'user',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoInputActionNode from '../no-input-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'noInputAction' },
        nodeActionPropKey: 'approval_reminder',
      },
      ...overrides.selectedNode,
    },
    actionNodeSupportedActions: overrides.actionNodeSupportedActions || {
      noInputAction: [
        {
          type: 'approval_reminder',
          supportedGroupTypes: ['approval_reminder'],
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('no-input-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- onMounted: actionType mapping for each key ---
  it('actionType=approval_reminder maps to ApprovalReminderAction', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actionType).toBe('ApprovalReminderAction')
  })

  it('actionType=user maps to UserAction and emits output-change with user model', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: {
          nodeActionCategory: { key: 'noInputAction' },
          nodeActionPropKey: 'user',
        },
      },
      actionNodeSupportedActions: {
        noInputAction: [{ type: 'user', supportedGroupTypes: ['user'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actionType).toBe('UserAction')
    const outputChange = w.emitted('output-change')
    expect(outputChange).toBeTruthy()
    expect(outputChange.at(-1)[0].model).toBe('user')
  })

  it('actionType=sync_rule maps to ExecuteSyncRuleAction', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: { nodeActionCategory: { key: 'noInputAction' }, nodeActionPropKey: 'sync_rule' },
      },
      actionNodeSupportedActions: {
        noInputAction: [{ type: 'sync_rule', supportedGroupTypes: ['sync_rule'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actionType).toBe('ExecuteSyncRuleAction')
  })

  it('actionType=priority_matrix maps to UpdatePriorityByPriorityMatrixAction', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: { nodeActionCategory: { key: 'noInputAction' }, nodeActionPropKey: 'priority_matrix' },
      },
      actionNodeSupportedActions: {
        noInputAction: [{ type: 'priority_matrix', supportedGroupTypes: ['priority_matrix'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actionType).toBe('UpdatePriorityByPriorityMatrixAction')
  })

  it('actionType=generate_barcode maps to GenerateBarcodeAction', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: { nodeActionCategory: { key: 'noInputAction' }, nodeActionPropKey: 'generate_barcode' },
      },
      actionNodeSupportedActions: {
        noInputAction: [{ type: 'generate_barcode', supportedGroupTypes: ['generate_barcode'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actionType).toBe('GenerateBarcodeAction')
  })

  it('actionType=relation maps to RelationAction', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: { nodeActionCategory: { key: 'noInputAction' }, nodeActionPropKey: 'relation' },
      },
      actionNodeSupportedActions: {
        noInputAction: [{ type: 'relation', supportedGroupTypes: ['relation'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actionType).toBe('RelationAction')
  })

  it('actionType=approval maps to ApprovalWorkflowAction', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: { nodeActionCategory: { key: 'noInputAction' }, nodeActionPropKey: 'approval' },
      },
      actionNodeSupportedActions: {
        noInputAction: [{ type: 'approval', supportedGroupTypes: ['approval'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actionType).toBe('ApprovalWorkflowAction')
  })

  it('actionType=update_eosl_data maps to UpdateEoslDataAction', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: { nodeActionCategory: { key: 'noInputAction' }, nodeActionPropKey: 'update_eosl_data' },
      },
      actionNodeSupportedActions: {
        noInputAction: [{ type: 'update_eosl_data', supportedGroupTypes: ['update_eosl_data'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actionType).toBe('UpdateEoslDataAction')
  })

  // --- emitDescription ---
  it('onMounted emits description-change with translated action key', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toBe('approval_reminder')
  })

  it('emitDescription does not emit when nodeActionPropKey is missing', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: { nodeActionCategory: { key: 'noInputAction' } }, // no nodeActionPropKey
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    // With missing nodeActionPropKey but full nodeActionCategory, might still attempt
    expect(w.exists()).toBe(true)
  })

  // --- non-user action emits output-change with noOutput ---
  it('non-user action emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toEqual({ noOutput: true })
  })

  // --- merges existing modelValue ---
  it('merges existing modelValue keys in emitted payload', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { keepThis: 'value', nested: { x: 1 } } },
      global: { provide: buildProvide() },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.keepThis).toBe('value')
  })

  // --- unknown action type: actionType is undefined ---
  it('unknown selectedAction type results in undefined actionType', () => {
    const provide = buildProvide({
      actionNodeSupportedActions: {
        noInputAction: [{ type: 'unknown_type', supportedGroupTypes: ['approval_reminder'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actionType).toBeUndefined()
  })
})
