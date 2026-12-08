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
  getSupportedActionsDataApi: vi.fn(() =>
    Promise.resolve([
      { propKey: 'create_entry', supportedGroupTypes: ['create_entry'], label: 'Field 1' },
      { propKey: 'update_entry', supportedGroupTypes: ['update_entry'], label: 'Field 2' },
    ])
  ),
}))
vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: { name: 'ServiceCatalogPicker', template: '<div />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateServiceRequestNode from '../create-service-request-node.vue'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'service_catalog',
      attributes: {
        nodeActionCategory: { key: 'createServiceRequest' },
        nodeActionPropKey: 'create_service_request',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'request', type: 'normal' },
    subModuleName: '',
  },
})

describe('create-service-request-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('actionOptions: type=create filters by create_entry', async () => {
    getSupportedActionsDataApi.mockResolvedValue([
      { propKey: 'create_entry', supportedGroupTypes: ['create_entry'] },
      { propKey: 'update_entry', supportedGroupTypes: ['update_entry'] },
    ])
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] }, type: 'create' },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.every((a) => a.supportedGroupTypes?.includes('create_entry') || a.propKey === 'create_entry')).toBe(true)
  })

  it('actionOptions: type=update filters by update_entry', async () => {
    getSupportedActionsDataApi.mockResolvedValue([
      { propKey: 'create_entry', supportedGroupTypes: ['create_entry'] },
      { propKey: 'update_entry', supportedGroupTypes: ['update_entry'] },
    ])
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] }, type: 'update' },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.every((a) => a.supportedGroupTypes?.includes('update_entry') || a.propKey === 'update_entry')).toBe(true)
  })

  it('watch serviceCatalogId resets actions when oldValue differs from newValue', async () => {
    getSupportedActionsDataApi.mockResolvedValue([])
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [{ x: 1 }] } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    // Change to new catalog id — should reset actions
    await w.setProps({ modelValue: { serviceCatalogId: 2, actions: [{ x: 1 }] } })
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue') || []
    // Should have emitted a reset with actions:[]
    const resetEmit = emitted.find((e) => Array.isArray(e[0]?.actions) && e[0].actions.length === 0)
    expect(resetEmit).toBeTruthy()
  })

  it('outputChange emits with serviceCatalogId when set', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 99, actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].serviceCatalogId).toBe(99)
  })

  it('outputChange emits without serviceCatalogId when not set', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].serviceCatalogId).toBeUndefined()
  })

  it('handleDescriptionChange emits description-change with numbered descriptions', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange(['Field A', null, 'Field B'])
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toContain('1. Set Field A')
    expect(emitted[0][0]).toContain('2. Set Field B')
  })

  it('handleDescriptionChange filters out null/falsy descriptions', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange([null, undefined, ''])
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toBe('')
  })

  it('node computed returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('service_catalog')
  })
})
