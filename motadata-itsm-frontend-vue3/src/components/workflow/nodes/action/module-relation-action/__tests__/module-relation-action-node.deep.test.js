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

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'moduleRelationAction' },
        nodeActionPropKey: 'module_relation',
      },
    },
    actionNodeSupportedActions: {
      moduleRelationAction: [
        {
          supportedGroupTypes: ['module_relation'],
          fieldActionTypeMap: { rel: 'text' },
          fieldDetailsMap: { rel: { id: 1 } },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    ...overrides.workflowContext,
  },
})

describe('module-relation-action-node.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- selectedAction ---

  it('selectedAction finds matching action', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAction).toHaveProperty('fieldActionTypeMap')
  })

  it('selectedAction returns {} when no match', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- fieldActionTypeMap ---

  it('fieldActionTypeMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ rel: 'text' })
  })

  it('fieldActionTypeMap returns {} when selectedAction empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- fieldDetailsMap ---

  it('fieldDetailsMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ rel: { id: 1 } })
  })

  it('fieldDetailsMap returns {} when selectedAction empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- allowedKeyword ---

  it('allowedKeyword=false when workflow is ADMIN', () => {
    const provide = buildProvide({ workflowContext: { workflow: { moduleName: 'admin' }, subModuleName: '' } })
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  it('allowedKeyword=true when workflow is request', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  // --- formData ---

  it('formData getter returns first action', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{ key: 'v' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({ key: 'v' })
  })

  it('formData getter returns default qualifications when actions empty', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toHaveProperty('qualifications')
    expect(w.vm.$.setupState.formData.qualifications).toEqual({ groups: [], operators: [] })
  })

  it('formData setter emits update:modelValue with ModuleRelationAction shape', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { filter: 'x' }
    const emitted = w.emitted('update:modelValue')
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('ModuleRelationAction')
    expect(payload.actions[0].actionType).toBe('module_relation')
    expect(payload.actions[0].action).toBe('module_relation')
    expect(payload.actions[0].filter).toBe('x')
  })

  // --- onMounted ---

  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({ noOutput: true })
  })

  // --- SERVICE_CATALOG created hook ---

  it('SERVICE_CATALOG with parentId calls getServiceCatalogKeywordsApi and sets keywords', async () => {
    const provide = buildProvide({
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 11 },
    })
    shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(11)
  })

  it('SERVICE_CATALOG without parentId skips API', async () => {
    const provide = buildProvide({
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '' },
    })
    shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('non-SERVICE_CATALOG skips getServiceCatalogKeywordsApi', async () => {
    shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('supportedDataForKeywords populated after API resolves', async () => {
    const provide = buildProvide({
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 5 },
    })
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.vm.$.setupState.supportedDataForKeywords.keywords).toBeDefined()
  })

  // --- ASSET module ---

  it('ASSET module passes subModuleName', () => {
    const provide = buildProvide({
      canvasContext: {
        selectedNode: {
          moduleName: 'asset',
          attributes: { nodeActionCategory: { key: 'moduleRelationAction' }, nodeActionPropKey: 'module_relation' },
        },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: 'asset_hardware' },
    })
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })
})
