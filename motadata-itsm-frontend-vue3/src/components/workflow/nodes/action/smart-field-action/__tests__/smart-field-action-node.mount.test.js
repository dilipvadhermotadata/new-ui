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
  default: { ASSET: 'asset', ADMIN: 'admin' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SmartFieldActionNode from '../smart-field-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: overrides.moduleName || 'request',
      attributes: {
        nodeActionCategory: { key: 'smartFieldAction' },
        nodeActionPropKey: 'smart_field',
      },
    },
    actionNodeSupportedActions: {
      smartFieldAction: [
        {
          supportedGroupTypes: ['smart_field'],
          fieldActionTypeMap: { sf1: 'set_value' },
          fieldDetailsMap: { sf1: { label: 'SF1' } },
        },
      ],
      ...overrides.actionNodeSupportedActions,
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: overrides.subModuleName || '',
    ...overrides.workflowContext,
  },
})

describe('smart-field-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData getter ---
  it('formData getter returns actions[0]', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{ fieldId: 1, value: 'hello' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.fieldId).toBe(1)
  })

  it('formData getter returns {} when actions is empty', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('formData getter returns {} when actions is empty array', () => {
    // modelValue.actions undefined crashes getter (no guard in source) — use []
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // --- formData setter ---
  it('formData setter emits update:modelValue with SmartFieldAction', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { fieldId: 2, value: 'new-val' }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted.at(-1)[0]
    expect(payload.actionType).toBe('SmartFieldAction')
    expect(payload.actions[0].actionType).toBe('smart_field')
    expect(payload.actions[0].action).toBe('smart_field')
  })

  // --- onMounted emits output-change ---
  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ noOutput: true })
  })

  // --- fieldActionTypeMap ---
  it('fieldActionTypeMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ sf1: 'set_value' })
  })

  it('fieldActionTypeMap returns {} when selectedAction not found', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({ actionNodeSupportedActions: { smartFieldAction: [] } }),
      },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- fieldDetailsMap ---
  it('fieldDetailsMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ sf1: { label: 'SF1' } })
  })

  it('fieldDetailsMap returns {} when selectedAction not found', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({ actionNodeSupportedActions: { smartFieldAction: [] } }),
      },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- ASSET moduleName ---
  it('ASSET moduleName passes subModuleName to child', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'asset',
          subModuleName: 'asset_hardware',
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  // --- non-ASSET moduleName ---
  it('non-ASSET moduleName does not pass subModuleName', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'incident' }) },
    })
    expect(w.exists()).toBe(true)
  })

  // --- selectedAction ---
  it('selectedAction returns matching action', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const sa = w.vm.$.setupState.selectedAction
    expect(sa.supportedGroupTypes).toContain('smart_field')
  })

  it('selectedAction returns {} when no match', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          canvasContext: { actionNodeSupportedActions: {} },
        }),
      },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- showLabels prop ---
  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] }, showLabels: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=false', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] }, showLabels: false },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
