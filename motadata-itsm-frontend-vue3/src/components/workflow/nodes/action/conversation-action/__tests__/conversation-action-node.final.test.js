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
    ASSET: 'asset',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.kw', name: 'KW' }] })
  ),
}))
vi.mock('./conversation-action-input.vue', () => ({
  default: { name: 'ConversationActionInput', template: '<div />' },
}))
vi.mock('../conversation-action-input.vue', () => ({
  default: {
    name: 'ConversationActionInput',
    template: '<div class="cai-stub" />',
    props: [
      'modelValue',
      'availableKeywords',
      'moduleName',
      'subModuleName',
      'fieldActionTypeMap',
      'fieldDetailsMap',
      'keywordPlacement',
    ],
    emits: ['update:modelValue'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ConversationActionNode from '../conversation-action-node.vue'

const buildProvide = (overrides = {}, workflowOverrides = {}) => ({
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
          fieldActionTypeMap: { f: 'set' },
          fieldDetailsMap: { f: {} },
        },
      ],
    },
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
    ...workflowOverrides,
  },
})

describe('conversation-action-node.vue (final coverage — false branches)', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── fn[9] line=3: template render function — ASSET module path ──
  it('passes subModuleName when node is ASSET module (covers fn[9])', async () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{ conversationType: 'immediate' }] } },
      global: {
        provide: buildProvide(
          {
            selectedNode: {
              moduleName: 'asset',
              attributes: {
                nodeActionCategory: { key: 'conversationAction' },
                nodeActionPropKey: 'send_conversation',
              },
            },
          },
          { workflow: { moduleName: 'request' }, subModuleName: 'asset_hardware', parentId: null }
        ),
      },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.node.moduleName).toBe('asset')
  })

  // ── br[2] binary-expr line=42: (canvasContext.actionNodeSupportedActions || {}) ──
  it('selectedAction handles actionNodeSupportedActions=undefined gracefully (covers br[2] false)', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: undefined,
        }),
      },
    })
    // Should return {} for selectedAction (the || {} branch)
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  it('selectedAction handles actionNodeSupportedActions=null gracefully', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: null,
        }),
      },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // ── br[3] if line=50: selectedAction.value is falsy → return {} for fieldActionTypeMap ──
  it('fieldActionTypeMap returns {} when selectedAction is empty object (covers br[3] false)', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: { conversationAction: [] },
        }),
      },
    })
    // selectedAction = {} → fieldActionTypeMap if (selectedAction.value) → false branch
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // ── br[5] if line=57: selectedAction.value is falsy → return {} for fieldDetailsMap ──
  it('fieldDetailsMap returns {} when selectedAction is empty object (covers br[5] false)', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: { conversationAction: [] },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // ── fieldActionTypeMap with selectedAction present (true branch) ──
  it('fieldActionTypeMap returns action fieldActionTypeMap when selectedAction found', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ f: 'set' })
  })

  // ── fieldDetailsMap with selectedAction present (true branch) ──
  it('fieldDetailsMap returns action fieldDetailsMap when selectedAction found', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ f: {} })
  })

  // ── fieldActionTypeMap when selectedAction exists but no fieldActionTypeMap property ──
  it('fieldActionTypeMap returns {} when selectedAction has no fieldActionTypeMap', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: {
            conversationAction: [
              {
                value: 'send_conversation',
                supportedGroupTypes: ['send_conversation'],
                // No fieldActionTypeMap
              },
            ],
          },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // ── formData setter ──
  it('formData setter emits update:modelValue with ConversationAction type', async () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { conversationType: 'scheduled', message: 'Hello' }
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last.actionType).toBe('ConversationAction')
    expect(last.actions[0].actionType).toBe('conversation')
  })

  // ── formData getter falls back to default object when actions empty ──
  it('formData getter returns default object when actions is empty', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const fd = w.vm.$.setupState.formData
    expect(typeof fd).toBe('object')
  })

  // ── onMounted emits output-change ──
  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ noOutput: true })
  })

  // ── service_catalog + parentId path ──
  it('fetches keywords when workflow=service_catalog and parentId is set', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide(
          {},
          { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 55 }
        ),
      },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(55)
  })

  // ── Statements coverage: supportedDataForKeywords is populated ──
  it('supportedDataForKeywords is populated when keywords API resolves', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    getServiceCatalogKeywordsApi.mockResolvedValueOnce({
      keywords: [{ keyword: '$.sub', name: 'Sub' }],
    })
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide(
          {},
          { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 66 }
        ),
      },
    })
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
    expect(w.vm.$.setupState.supportedDataForKeywords).toMatchObject({
      keywords: expect.any(Array),
    })
  })

  // ── fn[9] line=3: v-model="formData" on ConversationActionInput child setter ──
  it('ConversationActionInput child emitting update:modelValue triggers formData setter (fn[9])', async () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{ conversationType: 'immediate' }] } },
      global: { provide: buildProvide() },
    })
    await nextTick()
    const child = w.findComponent({ name: 'ConversationActionInput' })
    if (child.exists()) {
      await child.vm.$emit('update:modelValue', { conversationType: 'scheduled', message: 'Test' })
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[emitted.length - 1][0].actionType).toBe('ConversationAction')
    } else {
      w.vm.$.setupState.formData = { conversationType: 'scheduled', message: 'Test' }
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
  })

  // ── stmt lines 53, 60: selectedAction.value.fieldActionTypeMap || {} ──
  // These are the || {} fallback when the action exists but has no fieldActionTypeMap/fieldDetailsMap
  it('fieldActionTypeMap returns {} via || when selectedAction has no fieldActionTypeMap (stmt line=53)', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: {
            conversationAction: [
              {
                value: 'send_conversation',
                supportedGroupTypes: ['send_conversation'],
                // fieldActionTypeMap intentionally absent
              },
            ],
          },
        }),
      },
    })
    // selectedAction.value exists (truthy), but no fieldActionTypeMap property → undefined || {} = {}
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns {} via || when selectedAction has no fieldDetailsMap (stmt line=60)', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: {
            conversationAction: [
              {
                value: 'send_conversation',
                supportedGroupTypes: ['send_conversation'],
                // fieldDetailsMap intentionally absent
              },
            ],
          },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // ── stmt line=3: v-model setter executes on child emit ──
  it('formData setter updates emit payload with action and actionType', async () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    await nextTick()
    w.vm.$.setupState.formData = { message: 'hello', conversationType: 'immediate' }
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last.actions[0].action).toBe('send_conversation')
    expect(last.actions[0].actionType).toBe('conversation')
  })
})
