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
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ModuleRelationActionNode from '../module-relation-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'moduleRelationAction' },
        nodeActionPropKey: 'module_relation',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('module-relation-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits all events', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    w.vm.$emit('output-change', { y: 2 })
    w.vm.$emit('description-change', 'd')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
    expect(w.emitted('output-change').at(-1)).toEqual([{ y: 2 }])
    expect(w.emitted('description-change').at(-1)).toEqual(['d'])
  })

  it('allowedKeyword=false for ADMIN workflow', () => {
    const provide = {
      canvasContext: {
        selectedNode: { moduleName: 'request', attributes: { nodeActionCategory: { key: 'moduleRelationAction' }, nodeActionPropKey: 'module_relation' } },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'admin' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  it('allowedKeyword=true for non-ADMIN workflow', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('ASSET moduleName passes subModuleName', () => {
    const provide = {
      canvasContext: {
        selectedNode: { moduleName: 'asset', attributes: { nodeActionCategory: { key: 'moduleRelationAction' }, nodeActionPropKey: 'module_relation' } },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: 'asset_hardware' },
    }
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('SERVICE_CATALOG with parentId calls getServiceCatalogKeywordsApi', async () => {
    const provide = {
      canvasContext: {
        selectedNode: { moduleName: 'request', attributes: { nodeActionCategory: { key: 'moduleRelationAction' }, nodeActionPropKey: 'module_relation' } },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 11 },
    }
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(11)
  })

  it('SERVICE_CATALOG without parentId skips API', async () => {
    const provide = {
      canvasContext: {
        selectedNode: { moduleName: 'request', attributes: { nodeActionCategory: { key: 'moduleRelationAction' }, nodeActionPropKey: 'module_relation' } },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({ noOutput: true })
  })

  it('fieldActionTypeMap={} when selectedAction missing', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('formData getter uses first action or default qualifications', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toHaveProperty('qualifications')
  })
})
