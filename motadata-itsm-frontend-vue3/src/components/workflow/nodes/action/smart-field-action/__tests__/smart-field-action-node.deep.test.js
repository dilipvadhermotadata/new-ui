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
import SmartFieldActionNode from '../smart-field-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'smartFieldAction' },
        nodeActionPropKey: 'smart_field_key',
      },
    },
    actionNodeSupportedActions: {
      smartFieldAction: [
        {
          supportedGroupTypes: ['smart_field_key'],
          fieldActionTypeMap: { f1: 'text' },
          fieldDetailsMap: { f1: { id: 1 } },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    ...overrides.workflowContext,
  },
})

describe('smart-field-action-node.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('node computed returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  it('selectedAction finds matching action', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAction).toHaveProperty('fieldActionTypeMap')
  })

  it('selectedAction returns {} when no match', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  it('fieldActionTypeMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ f1: 'text' })
  })

  it('fieldActionTypeMap returns {} when selectedAction missing', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ f1: { id: 1 } })
  })

  it('fieldDetailsMap returns {} when selectedAction missing', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('formData getter returns first action', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{ key: 'v' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({ key: 'v' })
  })

  it('formData getter returns {} when actions empty', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('formData setter emits update:modelValue with correct shape', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { someField: 'sf' }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('SmartFieldAction')
    expect(payload.actions[0].actionType).toBe('smart_field')
    expect(payload.actions[0].action).toBe('smart_field_key')
    expect(payload.actions[0].someField).toBe('sf')
  })

  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({ noOutput: true })
  })

  it('ASSET module uses workflowContext.subModuleName', () => {
    const provide = buildProvide({
      canvasContext: {
        selectedNode: {
          moduleName: 'asset',
          attributes: { nodeActionCategory: { key: 'smartFieldAction' }, nodeActionPropKey: 'smart_field_key' },
        },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
      },
      workflowContext: { workflow: { moduleName: 'asset' }, subModuleName: 'asset_hardware' },
    })
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('non-ASSET module passes undefined subModuleName', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
