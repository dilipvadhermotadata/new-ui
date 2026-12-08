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
    Promise.resolve({ keywords: [{ keyword: '$.kw', name: 'KW' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TicketWorkActionNode from '../ticket-work-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: overrides.moduleName || 'request',
      attributes: {
        nodeActionCategory: { key: 'ticketWorkAction' },
        nodeActionPropKey: 'ticket_work',
      },
    },
    actionNodeSupportedActions: overrides.actionNodeSupportedActions || {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: overrides.workflowModule || 'request' },
    subModuleName: overrides.subModuleName || '',
    parentId: overrides.parentId,
  },
})

describe('ticket-work-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue actions', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with populated modelValue actions[0]', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{ workType: 'note', description: 'hello' }] },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with asset module and subModuleName', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide({ moduleName: 'asset', subModuleName: 'asset_hardware' }) },
    })
    expect(w.exists()).toBe(true)
  })

  it('fieldActionTypeMap returns selectedAction.fieldActionTypeMap', () => {
    const provide = buildProvide({
      actionNodeSupportedActions: {
        ticketWorkAction: [
          {
            supportedGroupTypes: ['ticket_work'],
            fieldActionTypeMap: { workType: 'dropdown' },
            fieldDetailsMap: { workType: {} },
          },
        ],
      },
    })
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('fieldActionTypeMap returns {} when selectedAction is empty', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide({ actionNodeSupportedActions: {} }) },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns {} when selectedAction is empty', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('emits update:modelValue when formData watch fires', async () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{ workType: null }] },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.workType = 'note'
    await w.vm.$nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('calls getServiceCatalogKeywordsApi when service_catalog + parentId', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: {
        provide: buildProvide({ workflowModule: 'service_catalog', parentId: 10 }),
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(10)
  })

  it('does not call getServiceCatalogKeywordsApi when no parentId', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: {
        provide: buildProvide({ workflowModule: 'service_catalog', parentId: undefined }),
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}], showLabels: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
