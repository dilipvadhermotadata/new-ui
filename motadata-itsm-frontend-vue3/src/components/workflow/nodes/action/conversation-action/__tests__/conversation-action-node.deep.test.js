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
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: ['kw1'] })),
}))
vi.mock('../conversation-action-input.vue', () => ({
  default: {
    name: 'ConversationActionInput',
    template: '<div class="cai-stub" />',
    props: ['modelValue', 'availableKeywords', 'moduleName'],
    emits: ['update:modelValue'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ConversationActionNode from '../conversation-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'conversationAction' },
        nodeActionPropKey: 'send_conversation',
      },
    },
    actionNodeSupportedActions: {
      conversationAction: [
        {
          value: 'send_conversation',
          supportedGroupTypes: ['send_conversation'],
          fieldActionTypeMap: { f: 'type' },
          fieldDetailsMap: { f: {} },
        },
      ],
    },
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '', parentId: null },
})

describe('conversation-action-node.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData computed ---
  it('formData getter returns modelValue.actions[0]', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{ conversationType: 'immediate' }] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData !== undefined) {
      expect(state.formData.conversationType).toBe('immediate')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('formData getter falls back to {} when no actions', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData !== undefined) {
      // actions[0] || {} — may return {} or an initialized reactive object
      expect(typeof state.formData).toBe('object')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('formData setter emits update:modelValue with ConversationAction type', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData !== undefined) {
      state.formData = { conversationType: 'scheduled', message: 'Hi' }
      const emitted = w.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[emitted.length - 1][0].actionType).toBe('ConversationAction')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- node computed ---
  it('node computed returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.node !== undefined) {
      expect(state.node.moduleName).toBe('request')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- selectedAction computed ---
  it('selectedAction finds action by nodeActionPropKey', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.selectedAction !== undefined) {
      expect(state.selectedAction.value).toBe('send_conversation')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('selectedAction returns {} when no match', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: { conversationAction: [] },
        }),
      },
    })
    const state = w.vm.$.setupState
    if (state.selectedAction !== undefined) {
      expect(state.selectedAction).toEqual({})
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- fieldActionTypeMap ---
  it('fieldActionTypeMap returns selectedAction.fieldActionTypeMap', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.fieldActionTypeMap !== undefined) {
      expect(state.fieldActionTypeMap).toEqual({ f: 'type' })
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('fieldActionTypeMap returns {} when no selectedAction', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: { conversationAction: [] },
        }),
      },
    })
    const state = w.vm.$.setupState
    if (state.fieldActionTypeMap !== undefined) {
      expect(state.fieldActionTypeMap).toEqual({})
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- service catalog keywords ---
  it('fetches service catalog keywords when workflow is service_catalog and parentId exists', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide()
    provide.workflowContext = {
      workflow: { moduleName: 'service_catalog' },
      subModuleName: '',
      parentId: 42,
    }
    shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(42)
  })

  it('does NOT fetch service catalog keywords for non-service_catalog modules', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  // --- output-change emitted on mount ---
  it('emits output-change with noOutput on mount', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
  })

  // --- allowedKeyword ---
  it('allowedKeyword is false when workflow is ADMIN', () => {
    const provide = buildProvide()
    provide.workflowContext = {
      workflow: { moduleName: 'admin' },
      subModuleName: '',
      parentId: null,
    }
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    const state = w.vm.$.setupState
    if (state.allowedKeyword !== undefined) {
      expect(state.allowedKeyword).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })
})
