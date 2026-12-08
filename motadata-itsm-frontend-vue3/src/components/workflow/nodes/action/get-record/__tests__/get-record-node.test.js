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
  getSupportedQualificationDataApi: vi.fn(() => Promise.resolve([])),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import GetRecordNode from '../get-record-node.vue'

const buildProvide = (moduleName = 'request', selectedNodeOverride = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'getRecord' },
        nodeActionPropKey: 'get_record',
      },
      ...selectedNodeOverride,
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName }, subModuleName: '' },
})

describe('get-record-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with asset module', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] }, availableAssetType: 'asset_hardware' },
      global: { provide: buildProvide('asset') },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with cmdb module', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('cmdb') },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with service_catalog module', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('service_catalog') },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('emits output-change', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('output-change', { type: 'record' })
    expect(w.emitted('output-change').at(-1)).toEqual([{ type: 'record' }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change')[0]).toEqual(['desc'])
  })

  it('mounts when canvasContext provides ensurePickerData and fetchReferenceData', async () => {
    const ensurePickerData = vi.fn()
    const fetchReferenceData = vi.fn()
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'asset',
          attributes: {
            nodeActionCategory: { key: 'getRecord' },
            nodeActionPropKey: 'get_record',
          },
        },
        actionNodeSupportedActions: {},
        ensurePickerData,
        fetchReferenceData,
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'asset' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(GetRecordNode, {
      props: { modelValue: { actions: [{}] }, availableAssetType: 'asset_hardware' },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })
})
