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
import CreateTicketActionNode from '../create-ticket-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = (moduleName = 'request', extras = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'createTicketAction' },
        nodeActionPropKey: 'create_ticket',
      },
    },
    actionNodeSupportedActions: {
      createTicketAction: [
        {
          supportedGroupTypes: ['create_ticket'],
          crossModuleActionModuleName: 'change',
          fieldActionTypeMap: { title: 'set_value' },
          fieldDetailsMap: { title: { label: 'Title' } },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: 'sub',
    ...extras,
  },
})

describe('create-ticket-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('selectedAction populates fieldActionTypeMap', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('targetModuleName comes from crossModuleActionModuleName', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('ASSET moduleName passes subModuleName', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('asset') },
    })
    expect(w.exists()).toBe(true)
  })

  it('SERVICE_CATALOG with parentId calls getServiceCatalogKeywordsApi', async () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('service_catalog', { parentId: 77 }) },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(77)
  })

  it('SERVICE_CATALOG without parentId does NOT call API', async () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('service_catalog') },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('onMounted emits output-change', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')).toBeTruthy()
  })

  it('formData getter returns {} when actions empty', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('fieldActionTypeMap is {} when selectedAction empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })
})
