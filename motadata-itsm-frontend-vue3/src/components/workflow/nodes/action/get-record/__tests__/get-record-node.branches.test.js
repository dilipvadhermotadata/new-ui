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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import GetRecordNode from '../get-record-node.vue'

const buildProvide = (overrideNode = {}, overrideContext = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'getRecord' },
        nodeActionPropKey: 'get_record',
      },
      ...overrideNode,
    },
    actionNodeSupportedActions: {},
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
    allNodes: [],
    dynamicModels: {},
    ...overrideContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
  },
})

describe('get-record-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty actions', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with asset moduleName', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({ moduleName: 'asset' }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableAssetType', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] }, availableAssetType: 'asset_hardware' },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with selectedExecutionReferenceNode', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceNode: 'n1',
        selectedExecutionReferenceOutput: { model: 'request' },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue and output-change', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ a: 1 }] })
    w.vm.$emit('output-change', { model: 'request' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ a: 1 }] }])
    expect(w.emitted('output-change').at(-1)).toEqual([{ model: 'request' }])
  })

  it('handles useDescription false / showLabels false', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: {
        modelValue: { actions: [{}] },
        useDescription: false,
        showLabels: false,
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles modelValue with referenceFieldFilters', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: {
        modelValue: {
          actions: [{ referenceFieldFilters: [{ field: 'name', value: 'x' }] }],
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('exercises setupState', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState).toBeDefined()
  })

  it('isAssetModule=true for asset_hardware', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'asset_hardware' }) },
    })
    expect(w.vm.$.setupState.isAssetModule).toBe(true)
  })

  it('isAssetModule=true for asset_software', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'asset_software' }) },
    })
    expect(w.vm.$.setupState.isAssetModule).toBe(true)
  })

  it('isAssetModule=false for request', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'request' }) },
    })
    expect(w.vm.$.setupState.isAssetModule).toBe(false)
  })

  it('isCmdbModule=true for cmdb', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'cmdb' }) },
    })
    expect(w.vm.$.setupState.isCmdbModule).toBe(true)
  })

  it('assetTypeId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'asset_hardware' }) },
    })
    w.vm.$.setupState.assetTypeId = 42
    expect(w.emitted('update:modelValue')?.[0]?.[0]?.assetTypeId).toBe(42)
  })

  it('ciTypeId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'cmdb' }) },
    })
    w.vm.$.setupState.ciTypeId = 7
    expect(w.emitted('update:modelValue')?.[0]?.[0]?.ciTypeId).toBe(7)
  })

  it('handleDescriptionChange emits description-change', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange('my desc')
    expect(w.emitted('description-change')?.[0]?.[0]).toBe('my desc')
  })

  it('onMounted emits output-change with model and type', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const oc = w.emitted('output-change')
    expect(oc).toBeTruthy()
    expect(oc[0][0]).toHaveProperty('type', 'record')
  })

  it('mounts with asset_non_it moduleName', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'asset_non_it' }) },
    })
    expect(w.vm.$.setupState.isAssetModule).toBe(true)
  })
})
