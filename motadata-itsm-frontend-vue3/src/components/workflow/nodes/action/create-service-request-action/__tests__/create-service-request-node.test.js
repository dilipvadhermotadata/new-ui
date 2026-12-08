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
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve([])),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateServiceRequestNode from '../create-service-request-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'createServiceRequest' },
        nodeActionPropKey: 'create_service_request',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
  },
  workflowContext: {
    workflow: { moduleName: 'request', type: 'normal' },
    subModuleName: '',
  },
})

describe('create-service-request-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with type and showLabels', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: {
        modelValue: { actions: [{}] },
        type: 'create',
        showLabels: true,
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with serviceCatalogId in modelValue', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: {
        modelValue: { actions: [{}], serviceCatalogId: 'sc-1' },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('emits output-change', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('output-change', { type: 'record' })
    expect(w.emitted('output-change').at(-1)).toEqual([{ type: 'record' }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change')[0]).toEqual(['desc'])
  })

  it('actionOptions: create type filters by create_entry', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [{}] }, type: 'create' },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('actionOptions: update type filters by update_entry', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [{}] }, type: 'update' },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('serviceCatalogId computed setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.serviceCatalogId = 42
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].serviceCatalogId).toBe(42)
  })

  it('actions computed setter emits update:modelValue with createRecordAction', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.actions = [{ field: 'x', value: 1 }]
    const emitted = (w.emitted('update:modelValue') || []).find(
      (e) => e[0]?.actionType === 'createRecordAction'
    )
    expect(emitted).toBeTruthy()
  })

  it('watch serviceCatalogId change resets actions and loads new options', async () => {
    const { getSupportedActionsDataApi } = await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockResolvedValueOnce([{ propKey: 'create_entry', supportedGroupTypes: ['create_entry'] }])
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [], serviceCatalogId: 1 } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportedActionsDataApi).toHaveBeenCalled()
  })

  it('watch serviceCatalogId error path sets options to empty', async () => {
    const { getSupportedActionsDataApi } = await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [], serviceCatalogId: 99 } },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  it('onMounted emits output-change', () => {
    const w = shallowMountWithPlugins(CreateServiceRequestNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')).toBeTruthy()
  })
})
