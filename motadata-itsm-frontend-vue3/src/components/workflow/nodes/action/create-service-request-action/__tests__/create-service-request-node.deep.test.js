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

let mockServiceCatalogActions = []
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve(mockServiceCatalogActions)),
}))
vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: { name: 'ServiceCatalogPicker', template: '<div />' },
}))
vi.mock('../update-action/update-action-list.vue', () => ({
  default: {
    name: 'UpdateActionList',
    template: '<div class="ual-stub" />',
    props: ['modelValue', 'actionOptions', 'moduleName', 'subModuleName'],
    emits: ['update:modelValue', 'description-change'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateServiceRequestNode from '../create-service-request-node.vue'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

const buildProvide = (moduleNameOverride = 'request') => ({
  canvasContext: {
    selectedNode: {
      moduleName: moduleNameOverride,
      attributes: {
        nodeActionCategory: { key: 'createServiceRequest' },
        nodeActionPropKey: 'create_service_request',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'request', type: 'normal' },
    subModuleName: '',
  },
})

describe('create-service-request-node.vue deep coverage', () => {
  beforeEach(() => {
    mockServiceCatalogActions = []
    vi.clearAllMocks()
  })

  // --- serviceCatalogId computed ---
  it('serviceCatalogId getter returns modelValue.serviceCatalogId', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [], serviceCatalogId: 42 } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.serviceCatalogId).toBe(42)
  })

  it('serviceCatalogId getter returns undefined when not set', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.serviceCatalogId).toBeUndefined()
  })

  it('serviceCatalogId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.serviceCatalogId = 55
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].serviceCatalogId).toBe(55)
  })

  // --- actions computed ---
  it('actions getter returns modelValue.actions', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [{ action: 'a' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.actions).toHaveLength(1)
  })

  it('actions setter emits update:modelValue with createRecordAction', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.actions = [{ action: 'priority' }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].actionType).toBe('createRecordAction')
  })

  // --- outputChange ---
  it('emits output-change on mount with moduleName', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].model).toBe('request')
    expect(emitted[0][0].type).toBe('record')
  })

  it('outputChange includes serviceCatalogId when set', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [], serviceCatalogId: 10 } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted[0][0].serviceCatalogId).toBe(10)
  })

  it('outputChange excludes serviceCatalogId when not set', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted[0][0].serviceCatalogId).toBeUndefined()
  })

  // --- actionOptions ---
  it('actionOptions: type=create filters by create_entry', async () => {
    getSupportedActionsDataApi.mockResolvedValueOnce([
      { propKey: 'create_entry', supportedGroupTypes: ['create_entry'] },
      { propKey: 'update_entry', supportedGroupTypes: ['update_entry'] },
    ])
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] }, type: 'create' },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.every((a) => a.supportedGroupTypes?.includes('create_entry') || a.propKey === 'create_entry')).toBe(true)
  })

  it('actionOptions: type=update filters by update_entry', async () => {
    getSupportedActionsDataApi.mockResolvedValueOnce([
      { propKey: 'create_entry', supportedGroupTypes: ['create_entry'] },
      { propKey: 'update_entry', supportedGroupTypes: ['update_entry'] },
    ])
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] }, type: 'update' },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.every((a) => a.supportedGroupTypes?.includes('update_entry') || a.propKey === 'update_entry')).toBe(true)
  })

  // --- watcher: serviceCatalogId ---
  it('watcher fetches actions when serviceCatalogId is set', async () => {
    getSupportedActionsDataApi.mockResolvedValue([])
    shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getSupportedActionsDataApi).toHaveBeenCalled()
  })

  it('watcher resets actions when serviceCatalogId changes', async () => {
    getSupportedActionsDataApi.mockResolvedValue([])
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [{ action: 'a' }] } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    await w.setProps({ modelValue: { serviceCatalogId: 2, actions: [{ action: 'a' }] } })
    await new Promise((r) => setTimeout(r, 10))
    const emitted = w.emitted('update:modelValue') || []
    const hasReset = emitted.some((e) => Array.isArray(e[0].actions) && e[0].actions.length === 0)
    expect(hasReset).toBe(true)
  })

  it('watcher handles API error gracefully', async () => {
    getSupportedActionsDataApi.mockRejectedValueOnce(new Error('API error'))
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { serviceCatalogId: 1, actions: [] } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(w.vm.$.setupState.serviceCatalogActionOptions).toEqual([])
  })

  // --- handleDescriptionChange ---
  it('handleDescriptionChange emits description-change with numbered list', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange(['Set field A', 'Set field B'])
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    const desc = emitted[emitted.length - 1][0]
    expect(desc).toContain('1.')
    expect(desc).toContain('2.')
  })

  it('handleDescriptionChange filters nulls', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange([null, 'Set field A', undefined])
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).not.toContain('null')
  })

  it('handleDescriptionChange with empty array emits empty string', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange([])
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).toBe('')
  })
})
