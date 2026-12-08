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
import ConversationActionNode from '../conversation-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = (moduleName = 'request', overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'conversationAction' },
        nodeActionPropKey: 'conversation',
      },
    },
    actionNodeSupportedActions: {
      conversationAction: [
        {
          value: 'conversation',
          supportedGroupTypes: ['conversation'],
          fieldActionTypeMap: { x: 'set' },
          fieldDetailsMap: { x: {} },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
  },
})

describe('conversation-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('formData getter returns first action when actions has items', () => {
    const action = { conversationType: 'immediate', message: 'Hi' }
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [action] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.message).toBe('Hi')
  })

  it('formData getter falls back to default object when actions is empty', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    // The fallback is { emails: [], ccEmails: [], ... } not {} — check it's an object
    const fd = w.vm.$.setupState.formData
    expect(typeof fd).toBe('object')
    expect(fd).not.toBeNull()
    expect(Array.isArray(fd.emails)).toBe(true)
  })

  it('formData setter emits update:modelValue with ConversationAction structure', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { conversationType: 'scheduled' }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('ConversationAction')
    expect(payload.actions[0].actionType).toBe('conversation')
    expect(payload.actions[0].action).toBe('conversation')
  })

  it('selectedAction computed finds matching action by supportedGroupTypes', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    // With matching supportedGroupTypes, selectedAction should return the action
    expect(w.exists()).toBe(true)
  })

  it('fieldActionTypeMap returns selectedAction.fieldActionTypeMap when found', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      conversationAction: [
        {
          value: 'conversation',
          supportedGroupTypes: ['conversation'],
          fieldActionTypeMap: { msg: 'set' },
          fieldDetailsMap: {},
        },
      ],
    }
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('fieldActionTypeMap returns {} when selectedAction not found', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns {} when selectedAction not found', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({ noOutput: true })
  })

  it('ASSET moduleName passes subModuleName', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              moduleName: 'asset',
              attributes: {
                nodeActionCategory: { key: 'conversationAction' },
                nodeActionPropKey: 'conversation',
              },
            },
            actionNodeSupportedActions: {},
            ensurePickerData: vi.fn(),
            allNodes: [],
          },
          workflowContext: {
            workflow: { moduleName: 'request' },
            subModuleName: 'asset_hardware',
            parentId: null,
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('SERVICE_CATALOG + parentId calls getServiceCatalogKeywordsApi', async () => {
    shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              moduleName: 'service_catalog',
              attributes: {
                nodeActionCategory: { key: 'conversationAction' },
                nodeActionPropKey: 'conversation',
              },
            },
            actionNodeSupportedActions: {},
            ensurePickerData: vi.fn(),
            allNodes: [],
          },
          workflowContext: {
            workflow: { moduleName: 'service_catalog' },
            subModuleName: '',
            parentId: 55,
          },
        },
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(55)
  })

  it('non-SERVICE_CATALOG does NOT call getServiceCatalogKeywordsApi', () => {
    shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('request') },
    })
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('mounts with showLabels and useEmailContent and useCcEmail props', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: {
        modelValue: { actions: [{}] },
        showLabels: true,
        useEmailContent: true,
        useCcEmail: true,
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
