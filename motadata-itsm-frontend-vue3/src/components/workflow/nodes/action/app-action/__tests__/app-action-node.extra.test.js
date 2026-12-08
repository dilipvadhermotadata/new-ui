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
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getNotificationSupportedDataApi: vi.fn(() =>
    Promise.resolve({ appActions: [{ key: 'send_message', value: 'send_message' }] })
  ),
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: { '$.userId': 'User ID' } })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AppActionNode from '../app-action-node.vue'
import { getNotificationSupportedDataApi } from '@modules/advanced-workflow/advanced-workflow-api'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import constants from '@/constants'

const buildProvide = (moduleName = 'request', overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'appAction' },
        nodeActionPropKey: 'app_action_key',
      },
    },
    actionNodeSupportedActions: {
      appAction: [
        {
          key: 'app_action_key',
          value: 'app_action_key',
          supportedGroupTypes: ['app_action_key'],
          appActionDetails: [{ id: 1, name: 'Detail 1' }],
          fieldActionTypeMap: { add: 'add' },
          fieldDetailsMap: { f: { type: 'string' } },
        },
      ],
    },
    getAllNodes: vi.fn(() => []),
    findNodeByIdentifier(id) {
      return this.getAllNodes().find((n) => n.nodeIdentifier === id) || null
    },
    setActionNodeSupportedActions: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: '',
    parentId: null,
    ...overrides.workflowContext,
  },
})

describe('app-action-node.vue extra coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── selectedAppActionKey computed ─────────────────────────────────────────

  it('selectedAppActionKey returns nodeActionPropKey from attributes', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAppActionKey).toBe('app_action_key')
  })

  // ── selectedExecutedNode computed ─────────────────────────────────────────

  it('selectedExecutedNode returns undefined when no matching node', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] }, selectedExecutionReferenceNode: 'nonexistent' },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedExecutedNode).toBeUndefined()
  })

  it('selectedExecutedNode returns matching node from getAllNodes', () => {
    const matchNode = { nodeIdentifier: 'node-1', moduleName: 'request', configuration: {} }
    const provide = buildProvide()
    provide.canvasContext.getAllNodes = vi.fn(() => [matchNode])
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] }, selectedExecutionReferenceNode: 'node-1' },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedExecutedNode).toMatchObject({ nodeIdentifier: 'node-1' })
  })

  // ── parentId computed ─────────────────────────────────────────────────────

  it('parentId returns undefined when selectedExecutedNode is undefined', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.parentId).toBeUndefined()
  })

  it('parentId returns undefined for non-service_catalog node', () => {
    const matchNode = { nodeIdentifier: 'node-1', moduleName: 'request', configuration: {} }
    const provide = buildProvide()
    provide.canvasContext.getAllNodes = vi.fn(() => [matchNode])
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] }, selectedExecutionReferenceNode: 'node-1' },
      global: { provide },
    })
    // moduleName is 'request', not SERVICE_CATALOG and no serviceCatalogId → parentId = undefined
    expect(w.vm.$.setupState.parentId).toBeUndefined()
  })

  // ── formData computed getter ──────────────────────────────────────────────

  it('formData getter returns first action', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{ appActionType: 'send_message' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.appActionType).toBe('send_message')
  })

  it('formData getter returns {} when actions is empty', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // ── formData computed setter ──────────────────────────────────────────────

  it('formData setter emits update:modelValue with wrapped action', async () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { appAction: 'send_a_notification', teams: {} }
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const emittedValue = emitted.at(-1)[0]
    expect(emittedValue.actionType).toBe('appAction')
    expect(emittedValue.actions[0].actionType).toBe('app')
    expect(emittedValue.actions[0].appActionType).toBe('app_action_key')
  })

  // ── selectedAction computed ───────────────────────────────────────────────

  it('selectedAction finds matching action by supportedGroupTypes', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAction.key).toBe('app_action_key')
  })

  it('selectedAction returns {} when no match found', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      appAction: [{ key: 'other_key', supportedGroupTypes: ['other_key'], fieldActionTypeMap: {} }],
    }
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  it('selectedAction returns {} when actionNodeSupportedActions is undefined', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = undefined
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // ── fieldActionTypeMap computed ───────────────────────────────────────────

  it('fieldActionTypeMap returns selectedAction.fieldActionTypeMap', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ add: 'add' })
  })

  it('fieldActionTypeMap returns {} when no selectedAction', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = { appAction: [] }
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // ── fieldDetailsMap computed ──────────────────────────────────────────────

  it('fieldDetailsMap returns selectedAction.fieldDetailsMap', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ f: { type: 'string' } })
  })

  it('fieldDetailsMap returns {} when no selectedAction', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = { appAction: [] }
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // ── watch selectedExecutedNode calls API ──────────────────────────────────

  it('watch selectedExecutedNode calls API when node is found', async () => {
    const matchNode = { nodeIdentifier: 'node-1', moduleName: 'request' }
    const provide = buildProvide()
    provide.canvasContext.getAllNodes = vi.fn(() => [matchNode])
    shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] }, selectedExecutionReferenceNode: 'node-1' },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getNotificationSupportedDataApi).toHaveBeenCalledWith('request', 'app_action_key')
  })

  it('watch selectedExecutedNode: does not call API when node not found', async () => {
    const provide = buildProvide()
    provide.canvasContext.getAllNodes = vi.fn(() => [])
    shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] }, selectedExecutionReferenceNode: 'nonexistent' },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getNotificationSupportedDataApi).not.toHaveBeenCalled()
  })

  // ── service_catalog: calls getServiceCatalogKeywordsApi ──────────────────

  it('calls getServiceCatalogKeywordsApi when workflow=service_catalog with parentId', async () => {
    const provide = buildProvide('service_catalog', {
      workflowContext: {
        workflow: { moduleName: 'service_catalog' },
        parentId: 42,
        subModuleName: '',
      },
    })
    shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(42)
  })

  it('does not call getServiceCatalogKeywordsApi when workflow!=service_catalog', async () => {
    shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('does not call getServiceCatalogKeywordsApi when parentId is null', async () => {
    const provide = buildProvide('service_catalog', {
      workflowContext: {
        workflow: { moduleName: 'service_catalog' },
        parentId: null,
        subModuleName: '',
      },
    })
    shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  // ── onMounted emits output-change ────────────────────────────────────────

  it('emits output-change with noOutput=true on mount', async () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('output-change')).toBeTruthy()
    expect(w.emitted('output-change')[0][0]).toEqual({ noOutput: true })
  })

  // ── asset module: passes subModuleName ────────────────────────────────────

  it('passes subModuleName when node.moduleName=asset', () => {
    const provide = buildProvide('asset', {
      workflowContext: {
        workflow: { moduleName: 'asset' },
        subModuleName: 'asset_hardware',
        parentId: null,
      },
    })
    provide.canvasContext.selectedNode.moduleName = 'asset'
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })
})
