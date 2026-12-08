import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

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
    ADMIN: 'admin',
    SERVICE_CATALOG: 'service_catalog',
    USER: 'user',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import PluginActionNode from '../plugin-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'pluginAction' },
        nodeActionPropKey: 'plugin',
      },
    },
    actionNodeSupportedActions: { pluginAction: [] },
    supportValueReferenceData: { options: [] },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...(overrides.canvasContext || {}),
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: undefined,
    ...(overrides.workflowContext || {}),
  },
})

function mount(modelValue = { actions: [{}] }, provide = buildProvide()) {
  return shallowMountWithPlugins(PluginActionNode, {
    props: { modelValue },
    global: { provide },
  })
}

describe('plugin-action-node.vue — branch coverage gaps', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── selectedAction: ?.includes false branch (no supportedGroupTypes) ──────
  it('selectedAction returns {} when action has no supportedGroupTypes', () => {
    const provide = buildProvide({
      canvasContext: {
        actionNodeSupportedActions: {
          pluginAction: [{ type: 'plugin' }], // no supportedGroupTypes
        },
        supportValueReferenceData: { options: [] },
      },
    })
    const w = mount({ actions: [{}] }, provide)
    expect(() => w.vm.$.setupState.selectedAction).not.toThrow()
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // ── selectedAction: find returns match (?.includes true branch) ───────────
  it('selectedAction returns matching action when supportedGroupTypes includes propKey', () => {
    const provide = buildProvide({
      canvasContext: {
        actionNodeSupportedActions: {
          pluginAction: [
            { type: 'plugin', supportedGroupTypes: ['plugin'], label: 'Plugin' },
          ],
        },
        supportValueReferenceData: { options: [] },
      },
    })
    const w = mount({ actions: [{}] }, provide)
    expect(w.vm.$.setupState.selectedAction.type).toBe('plugin')
  })

  // ── selectedAction: actionNodeSupportedActions[key] missing (|| [] branch) ─
  it('selectedAction returns {} when category key missing from supportedActions', () => {
    const provide = buildProvide({
      canvasContext: {
        actionNodeSupportedActions: {}, // pluginAction key missing
        supportValueReferenceData: { options: [] },
      },
    })
    const w = mount({ actions: [{}] }, provide)
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // ── actionOptions: uses category key (|| [] fallback) ────────────────────
  it('actionOptions returns [] when category key not found in supportedActions', () => {
    const provide = buildProvide({
      canvasContext: {
        actionNodeSupportedActions: {}, // no pluginAction key
        supportValueReferenceData: { options: [] },
      },
    })
    const w = mount({ actions: [{}] }, provide)
    expect(w.vm.$.setupState.actionOptions).toEqual([])
  })

  it('actionOptions returns array when category key found', () => {
    const provide = buildProvide({
      canvasContext: {
        actionNodeSupportedActions: {
          pluginAction: [{ type: 'plugin', label: 'Plugin A' }],
        },
        supportValueReferenceData: { options: [] },
      },
    })
    const w = mount({ actions: [{}] }, provide)
    expect(w.vm.$.setupState.actionOptions).toHaveLength(1)
  })

  // ── selectedAction: actionNodeSupportedActions is {} (all keys missing) ────
  it('selectedAction handles empty actionNodeSupportedActions object (all keys missing)', () => {
    const provide = buildProvide({
      canvasContext: {
        actionNodeSupportedActions: {}, // both pluginAction and others missing
        supportValueReferenceData: { options: [] },
      },
    })
    const w = mount({ actions: [{}] }, provide)
    // ({})[key] → undefined → || [] → .find → undefined → || {}
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // ── formData getter: actions[0] falsy (|| {} branch) ─────────────────────
  it('formData getter returns {} when actions is empty', () => {
    const w = mount({ actions: [] })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // ── formData setter: emits correct structure ──────────────────────────────
  it('formData setter emits update:modelValue with PluginAction shape', async () => {
    const w = mount({ actions: [{ pluginIdentifier: 'my-plugin' }] })
    w.vm.$.setupState.formData = { pluginIdentifier: 'updated-plugin' }
    await w.vm.$nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].actionType).toBe('PluginAction')
    expect(emitted.at(-1)[0].actions[0].actionType).toBe('plugin')
    expect(emitted.at(-1)[0].actions[0].pluginIdentifier).toBe('updated-plugin')
  })

  // ── availableKeywords: returns undefined when supportedDataForKeywords is {} ─
  it('availableKeywords returns undefined when no keywords loaded', () => {
    const w = mount({ actions: [{}] })
    // supportedDataForKeywords starts as {} — .keywords is undefined
    expect(w.vm.$.setupState.availableKeywords).toBeUndefined()
  })

  // ── created: service_catalog + parentId → calls getServiceCatalogKeywordsApi ─
  it('created block: calls getServiceCatalogKeywordsApi with parentId when service_catalog', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({
      workflowContext: {
        workflow: { moduleName: 'service_catalog' },
        parentId: 99,
        subModuleName: '',
      },
    })
    mount({ actions: [{}] }, provide)
    await flushPromises()
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(99)
  })

  // ── created: service_catalog without parentId → does NOT call api ─────────
  it('created block: does not call api when parentId is undefined', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({
      workflowContext: {
        workflow: { moduleName: 'service_catalog' },
        parentId: undefined,
        subModuleName: '',
      },
    })
    mount({ actions: [{}] }, provide)
    await flushPromises()
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  // ── created: non-service_catalog → does NOT call api ─────────────────────
  it('created block: does not call api for non-service_catalog module', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({
      workflowContext: {
        workflow: { moduleName: 'request' },
        parentId: 55,
        subModuleName: '',
      },
    })
    mount({ actions: [{}] }, provide)
    await flushPromises()
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  // ── outputMappingKeyOptions: maps options correctly ───────────────────────
  it('outputMappingKeyOptions maps supportValueReferenceData options to text/key', () => {
    const provide = buildProvide({
      canvasContext: {
        actionNodeSupportedActions: { pluginAction: [] },
        supportValueReferenceData: {
          options: [
            { label: 'Field A', value: 'fa' },
            { label: 'Field B', value: 'fb' },
          ],
        },
      },
    })
    const w = mount({ actions: [{}] }, provide)
    const opts = w.vm.$.setupState.outputMappingKeyOptions
    expect(opts).toHaveLength(2)
    expect(opts[0]).toEqual({ text: 'Field A', key: 'fa' })
    expect(opts[1]).toEqual({ text: 'Field B', key: 'fb' })
  })

  it('outputMappingKeyOptions returns [] when options is empty', () => {
    const w = mount({ actions: [{}] })
    expect(w.vm.$.setupState.outputMappingKeyOptions).toEqual([])
  })
})
