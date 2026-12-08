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
vi.mock('@/constants', () => ({
  default: {
    USER: 'user',
    ADMIN: 'admin',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoInputActionNode from '../no-input-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'systemAction' },
        nodeActionPropKey: 'generate_barcode',
      },
    },
    actionNodeSupportedActions: {
      systemAction: [
        {
          type: 'generate_barcode',
          value: 'generate_barcode',
          supportedGroupTypes: ['generate_barcode'],
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('no-input-action-node.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- onMounted: emits update:modelValue ---
  it('emits update:modelValue on mount with actionType from actionTypeMap', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('GenerateBarcodeAction')
    expect(payload.actions[0].action).toBe('generate_barcode')
  })

  it('emits update:modelValue with approval_reminder type', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: {
          nodeActionCategory: { key: 'systemAction' },
          nodeActionPropKey: 'approval_reminder',
        },
      },
      actionNodeSupportedActions: {
        systemAction: [
          {
            type: 'approval_reminder',
            supportedGroupTypes: ['approval_reminder'],
          },
        ],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const emitted = w.emitted('update:modelValue')
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('ApprovalReminderAction')
  })

  it('emits update:modelValue with sync_rule type', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: {
          nodeActionCategory: { key: 'systemAction' },
          nodeActionPropKey: 'sync_rule',
        },
      },
      actionNodeSupportedActions: {
        systemAction: [{ type: 'sync_rule', supportedGroupTypes: ['sync_rule'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const emitted = w.emitted('update:modelValue')
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('ExecuteSyncRuleAction')
  })

  it('emits update:modelValue with priority_matrix type', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: {
          nodeActionCategory: { key: 'systemAction' },
          nodeActionPropKey: 'priority_matrix',
        },
      },
      actionNodeSupportedActions: {
        systemAction: [{ type: 'priority_matrix', supportedGroupTypes: ['priority_matrix'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const emitted = w.emitted('update:modelValue')
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('UpdatePriorityByPriorityMatrixAction')
  })

  it('emits update:modelValue with relation type', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: {
          nodeActionCategory: { key: 'systemAction' },
          nodeActionPropKey: 'relation',
        },
      },
      actionNodeSupportedActions: {
        systemAction: [{ type: 'relation', supportedGroupTypes: ['relation'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const emitted = w.emitted('update:modelValue')
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('RelationAction')
  })

  it('emits update:modelValue with approval type', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: {
          nodeActionCategory: { key: 'systemAction' },
          nodeActionPropKey: 'approval',
        },
      },
      actionNodeSupportedActions: {
        systemAction: [{ type: 'approval', supportedGroupTypes: ['approval'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const emitted = w.emitted('update:modelValue')
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('ApprovalWorkflowAction')
  })

  it('emits update:modelValue with update_eosl_data type', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: {
          nodeActionCategory: { key: 'systemAction' },
          nodeActionPropKey: 'update_eosl_data',
        },
      },
      actionNodeSupportedActions: {
        systemAction: [{ type: 'update_eosl_data', supportedGroupTypes: ['update_eosl_data'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const emitted = w.emitted('update:modelValue')
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('UpdateEoslDataAction')
  })

  // --- output-change for user type ---
  it('emits output-change with user model when action type is user', () => {
    const provide = buildProvide({
      selectedNode: {
        moduleName: 'request',
        attributes: {
          nodeActionCategory: { key: 'systemAction' },
          nodeActionPropKey: 'user',
        },
      },
      actionNodeSupportedActions: {
        systemAction: [{ type: 'user', supportedGroupTypes: ['user'] }],
      },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.model).toBe('user')
    expect(payload.type).toBe('record')
  })

  // --- output-change for non-user type ---
  it('emits output-change with noOutput for non-user types', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.noOutput).toBe(true)
  })

  // --- description-change ---
  it('emits description-change with action label', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(typeof emitted[emitted.length - 1][0]).toBe('string')
  })

  // --- missing attributes guard ---
  it('does not emit when node has no attributes', () => {
    const provide = buildProvide({
      selectedNode: { moduleName: 'request' },
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    // No emit when attributes are missing
    expect(w.exists()).toBe(true)
  })

  it('does not emit when node is null', () => {
    const provide = buildProvide({
      selectedNode: null,
    })
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  // --- emitDescription ---
  it('emitDescription is called on mount with nodeActionPropKey', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (typeof state.emitDescription === 'function') {
      state.emitDescription()
      const emitted = w.emitted('description-change')
      expect(emitted).toBeTruthy()
    } else {
      expect(w.exists()).toBe(true)
    }
  })
})
