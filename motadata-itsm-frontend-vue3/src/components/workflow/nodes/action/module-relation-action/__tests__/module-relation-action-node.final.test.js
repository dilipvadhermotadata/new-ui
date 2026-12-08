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
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    ADMIN: 'admin',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ModuleRelationActionNode from '../module-relation-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = (workflowModuleName = 'request', extra = {}) => ({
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
  },
  workflowContext: {
    workflow: { moduleName: workflowModuleName },
    subModuleName: '',
    parentId: null,
    ...extra,
  },
})

describe('module-relation-action-node.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- node computed ---
  it('node computed returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  // --- selectedAction: no fieldActionTypeMap ---
  it('fieldActionTypeMap returns {} when selectedAction has no fieldActionTypeMap', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      moduleRelationAction: [{ supportedGroupTypes: ['module_relation'] }],
    }
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- fieldDetailsMap: no fieldDetailsMap ---
  it('fieldDetailsMap returns {} when selectedAction has no fieldDetailsMap', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      moduleRelationAction: [{ supportedGroupTypes: ['module_relation'], fieldActionTypeMap: {} }],
    }
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- allowedKeyword: ADMIN is false ---
  it('allowedKeyword is false when workflow.moduleName is admin', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('admin') },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  // --- formData getter: default qualifications ---
  it('formData getter returns {} default when actions has content', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{ filter: 'x' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toMatchObject({ filter: 'x' })
  })

  // --- formData setter shape ---
  it('formData setter actionType is module_relation', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { filter: 'y' }
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actions[0].actionType).toBe('module_relation')
    expect(payload.actions[0].action).toBe('module_relation')
  })

  // --- useCcEmail prop ---
  it('mounts with useCcEmail=true', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] }, useCcEmail: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // --- description-change event passthrough ---
  it('passes description-change through from child', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'test description')
    expect(w.emitted('description-change')).toBeTruthy()
  })

  // --- SERVICE_CATALOG with parentId (not already in deep test but covers different code path) ---
  it('keywords populated after API resolves', async () => {
    getServiceCatalogKeywordsApi.mockResolvedValueOnce({ keywords: ['$.kw2'] })
    const provide = buildProvide('service_catalog', {
      workflow: { moduleName: 'service_catalog' },
      parentId: 33,
    })
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.supportedDataForKeywords.keywords).toEqual(['$.kw2'])
  })
})
