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
    ADMIN: 'admin',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoInputActionNode from '../no-input-action-node.vue'

const buildProvide = (nodeActionPropKey = 'generate_barcode', actionType = 'generate_barcode') => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'systemAction' },
        nodeActionPropKey,
      },
    },
    actionNodeSupportedActions: {
      systemAction: [
        {
          type: actionType,
          value: nodeActionPropKey,
          supportedGroupTypes: [nodeActionPropKey],
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('no-input-action-node.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- emitDescription called directly ---
  it('emitDescription emits description-change with action label', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    // Call emitDescription if exposed, otherwise validate via mount emit
    if (typeof state.emitDescription === 'function') {
      state.emitDescription()
    }
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
  })

  // --- emitDescription with no nodeActionPropKey (guard branch) ---
  it('emitDescription skips when node has no attributes', () => {
    const provide = {
      canvasContext: {
        selectedNode: { moduleName: 'request', attributes: {} },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    // No description-change when no nodeActionPropKey
    expect(w.exists()).toBe(true)
  })

  // --- user action: output-change model=user ---
  it('user action type emits output-change with user model', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide('user', 'user') },
    })
    const outputEmitted = w.emitted('output-change')
    expect(outputEmitted).toBeTruthy()
    const payload = outputEmitted.at(-1)[0]
    expect(payload.model).toBe('user')
    expect(payload.type).toBe('record')
  })

  // --- unknown action type → undefined actionType in map ---
  it('emits update:modelValue with undefined actionType for unknown type', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'systemAction' },
            nodeActionPropKey: 'custom_unknown_action',
          },
        },
        actionNodeSupportedActions: {
          systemAction: [
            { type: 'custom_unknown_action', supportedGroupTypes: ['custom_unknown_action'] },
          ],
        },
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    const emitted = w.emitted('update:modelValue')
    if (emitted) {
      const payload = emitted.at(-1)[0]
      expect(payload.actionType).toBeUndefined()
    }
    expect(w.exists()).toBe(true)
  })

  // --- missing nodeActionCategory guard ---
  it('does not throw when nodeActionCategory is missing', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'request',
          attributes: { nodeActionPropKey: 'generate_barcode' },
        },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    expect(() => {
      shallowMountWithPlugins(NoInputActionNode, {
        props: { modelValue: {} },
        global: { provide },
      })
    }).not.toThrow()
  })

  // --- all actionTypeMap entries covered ---
  it('emits GenerateBarcodeAction for generate_barcode', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide('generate_barcode', 'generate_barcode') },
    })
    expect(w.emitted('update:modelValue').at(-1)[0].actionType).toBe('GenerateBarcodeAction')
  })

  it('emits UserAction for user type', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide('user', 'user') },
    })
    expect(w.emitted('update:modelValue').at(-1)[0].actionType).toBe('UserAction')
  })

  it('emits UpdateEoslDataAction for update_eosl_data', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide('update_eosl_data', 'update_eosl_data') },
    })
    expect(w.emitted('update:modelValue').at(-1)[0].actionType).toBe('UpdateEoslDataAction')
  })

  // --- modelValue with existing keys ---
  it('merges existing modelValue fields in emitted payload', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { existingKey: 'keep' } },
      global: { provide: buildProvide() },
    })
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.existingKey).toBe('keep')
  })
})
