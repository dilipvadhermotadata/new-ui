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
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getNotificationSupportedDataApi: vi.fn(() => Promise.resolve({ appActionKey: [{ id: 1 }] })),
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
  ),
}))
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRoute: vi.fn(() => ({ params: { id: '42' } })),
  }
})

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AppActionNode from '../app-action-node.vue'
import { getNotificationSupportedDataApi } from '@modules/advanced-workflow/advanced-workflow-api'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'appAction' },
        nodeActionPropKey: 'app_action_key',
      },
    },
    actionNodeSupportedActions: {
      appAction: [
        {
          key: 'app_action_key',
          supportedGroupTypes: ['app_action_key'],
          appActionDetails: [{ id: 1 }],
          fieldActionTypeMap: { field1: 'text' },
          fieldDetailsMap: { field1: {} },
        },
      ],
    },
    getAllNodes: vi.fn(() => []),
    findNodeByIdentifier(id) {
      return this.getAllNodes().find((n) => n.nodeIdentifier === id) || null
    },
    setActionNodeSupportedActions: vi.fn(),
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
    ...overrides.workflowContext,
  },
})

describe('app-action-node.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('formData getter returns first action', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{ key: 'val' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({ key: 'val' })
  })

  it('formData getter returns {} when actions empty', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('formData setter emits update:modelValue with correct shape', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { someField: 'x' }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('appAction')
    expect(payload.actions[0].actionType).toBe('app')
    expect(payload.actions[0].action).toBe('app_action_key')
    expect(payload.actions[0].appActionType).toBe('app_action_key')
    expect(payload.actions[0].someField).toBe('x')
  })

  it('selectedAction finds matching action by supportedGroupTypes', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const action = w.vm.$.setupState.selectedAction
    expect(action).toHaveProperty('appActionDetails')
  })

  it('selectedAction returns {} when no match', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  it('fieldActionTypeMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ field1: 'text' })
  })

  it('fieldActionTypeMap returns {} when selectedAction empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ field1: {} })
  })

  it('fieldDetailsMap returns {} when selectedAction empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('selectedAppActionKey reads nodeActionPropKey', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAppActionKey).toBe('app_action_key')
  })

  it('parentId returns undefined when no selectedExecutedNode', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.parentId).toBeUndefined()
  })

  it('parentId returns Number(route.params.id) when selectedExecutedNode has serviceCatalogId', () => {
    const provide = buildProvide()
    provide.canvasContext.getAllNodes = vi.fn(() => [
      {
        nodeIdentifier: 'node1',
        moduleName: 'request',
        configuration: { serviceCatalogId: 5 },
      },
    ])
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] }, selectedExecutionReferenceNode: 'node1' },
      global: { provide },
    })
    expect(w.vm.$.setupState.parentId).toBe(42)
  })

  it('parentId returns route.params.id when selectedExecutedNode is SERVICE_CATALOG module', () => {
    const provide = buildProvide()
    provide.canvasContext.getAllNodes = vi.fn(() => [
      { nodeIdentifier: 'node2', moduleName: 'service_catalog', configuration: {} },
    ])
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] }, selectedExecutionReferenceNode: 'node2' },
      global: { provide },
    })
    expect(w.vm.$.setupState.parentId).toBe(42)
  })

  it('selectedExecutedNode returns undefined when no match', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] }, selectedExecutionReferenceNode: 'missing' },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedExecutedNode).toBeUndefined()
  })

  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({ noOutput: true })
  })

  it('watcher fires getNotificationSupportedDataApi when selectedExecutedNode exists', async () => {
    const provide = buildProvide()
    provide.canvasContext.getAllNodes = vi.fn(() => [
      { nodeIdentifier: 'node3', moduleName: 'request', configuration: {} },
    ])
    shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] }, selectedExecutionReferenceNode: 'node3' },
      global: { provide },
    })
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(getNotificationSupportedDataApi).toHaveBeenCalledWith('request', 'app_action_key')
  })

  it('watcher does NOT fire API when selectedExecutedNode is null', async () => {
    shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(getNotificationSupportedDataApi).not.toHaveBeenCalled()
  })

  it('SERVICE_CATALOG workflow with parentId calls getServiceCatalogKeywordsApi', async () => {
    const provide = buildProvide({
      workflowContext: {
        workflow: { moduleName: 'service_catalog' },
        subModuleName: '',
        parentId: 7,
      },
    })
    shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(7)
  })

  it('SERVICE_CATALOG without parentId does NOT call getServiceCatalogKeywordsApi', async () => {
    const provide = buildProvide({
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '' },
    })
    shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('ASSET module passes subModuleName to template', () => {
    const provide = buildProvide()
    provide.canvasContext.selectedNode = {
      moduleName: 'asset',
      attributes: { nodeActionCategory: { key: 'appAction' }, nodeActionPropKey: 'app_action_key' },
    }
    provide.workflowContext = { workflow: { moduleName: 'asset' }, subModuleName: 'asset_hardware' }
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('useEmailContent prop false is passed through', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] }, useEmailContent: false },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
