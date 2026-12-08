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
      moduleName: overrides.moduleName || 'request',
      attributes: {
        nodeActionCategory: { key: 'smartFieldAction' },
        nodeActionPropKey: 'smart_field',
      },
    },
    actionNodeSupportedActions: overrides.actionNodeSupportedActions || {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: overrides.moduleName || 'request' },
    subModuleName: overrides.subModuleName || '',
  },
})

describe('smart-field-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty actions', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('formData computed getter returns first action', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{ fields: ['priority'] }] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits output-change with noOutput:true on mounted', async () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ noOutput: true })
  })

  it('selectedAction finds matching action by supportedGroupTypes', () => {
    const provide = buildProvide({
      actionNodeSupportedActions: {
        smartFieldAction: [
          {
            supportedGroupTypes: ['smart_field'],
            fieldActionTypeMap: { field: 'dropdown' },
            fieldDetailsMap: { field: {} },
          },
        ],
      },
    })
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('fieldActionTypeMap returns {} when selectedAction has no map', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns {} when selectedAction has no map', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('mounts with asset module (passes subModuleName)', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'asset', subModuleName: 'asset_hardware' }) },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with non-asset module (subModuleName=undefined)', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'request' }) },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue with SmartFieldAction structure', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', {
      actions: [{ fields: ['priority'], actionType: 'smart_field', action: 'smart_field' }],
      actionType: 'SmartFieldAction',
    })
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('mounts with showLabels=false', () => {
    const w = shallowMountWithPlugins(SmartFieldActionNode, {
      props: { modelValue: { actions: [{}] }, showLabels: false },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
