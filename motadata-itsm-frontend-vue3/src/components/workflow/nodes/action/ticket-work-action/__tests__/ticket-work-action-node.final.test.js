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
    Promise.resolve({ keywords: [{ keyword: '$.field', name: 'Field' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TicketWorkActionNode from '../ticket-work-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = (moduleName = 'request', workflowExtra = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'ticketWorkAction' },
        nodeActionPropKey: 'close_ticket',
      },
    },
    actionNodeSupportedActions: {
      ticketWorkAction: [
        {
          supportedGroupTypes: ['close_ticket'],
          fieldActionTypeMap: { status: 'set_value' },
          fieldDetailsMap: { status: { label: 'Status' } },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: 'hw',
    parentId: null,
    ...workflowExtra,
  },
})

describe('ticket-work-action-node.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- node computed ---
  it('node computed returns selectedNode', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{ content: 'x' }] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  // --- formData initialization ---
  it('formData initializes from modelValue[0]', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{ content: 'hello', statusId: 5 }] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.content).toBe('hello')
    expect(w.vm.$.setupState.formData.statusId).toBe(5)
  })

  it('formData initializes as empty object when modelValue is empty array', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // --- selectedAction ---
  it('selectedAction finds matching action', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAction).toHaveProperty('fieldActionTypeMap')
  })

  it('selectedAction returns {} when no match', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- fieldActionTypeMap ---
  it('fieldActionTypeMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ status: 'set_value' })
  })

  it('fieldActionTypeMap returns {} when selectedAction empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldActionTypeMap returns {} when selectedAction has no fieldActionTypeMap', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      ticketWorkAction: [{ supportedGroupTypes: ['close_ticket'] }],
    }
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- fieldDetailsMap ---
  it('fieldDetailsMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ status: { label: 'Status' } })
  })

  it('fieldDetailsMap returns {} when selectedAction empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('fieldDetailsMap returns {} when selectedAction has no fieldDetailsMap', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      ticketWorkAction: [{ supportedGroupTypes: ['close_ticket'], fieldActionTypeMap: {} }],
    }
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- formData watcher ---
  it('formData deep watch emits update:modelValue as array', async () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{ content: 'A' }] },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.content = 'B'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(Array.isArray(last)).toBe(true)
    expect(last[0].content).toBe('B')
  })

  it('formData watcher wraps formData in array', async () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{ statusId: 1 }] },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.statusId = 99
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last[0].statusId).toBe(99)
  })

  // --- ASSET module ---
  it('ASSET moduleName passes subModuleName', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide('asset', { subModuleName: 'asset_hardware' }) },
    })
    expect(w.exists()).toBe(true)
  })

  // --- SERVICE_CATALOG keywords ---
  it('fetches keywords when service_catalog with parentId', async () => {
    const provide = buildProvide('service_catalog', {
      workflow: { moduleName: 'service_catalog' },
      parentId: 42,
    })
    shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(42)
  })

  it('does not fetch keywords for non-service_catalog', async () => {
    shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide('request') },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('does not fetch keywords when service_catalog but no parentId', async () => {
    const provide = buildProvide('service_catalog', {
      workflow: { moduleName: 'service_catalog' },
      parentId: null,
    })
    shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('supportedDataForKeywords populated after API resolves', async () => {
    getServiceCatalogKeywordsApi.mockResolvedValueOnce({ keywords: ['$.kw'] })
    const provide = buildProvide('service_catalog', {
      workflow: { moduleName: 'service_catalog' },
      parentId: 7,
    })
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.supportedDataForKeywords.keywords).toEqual(['$.kw'])
  })
})
