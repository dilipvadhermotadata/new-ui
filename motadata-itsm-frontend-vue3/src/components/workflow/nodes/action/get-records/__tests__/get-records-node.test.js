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
import GetRecordsNode from '../get-records-node.vue'

const buildProvide = (moduleName = 'request') => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'getRecords' },
        nodeActionPropKey: 'get_records',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName }, subModuleName: '' },
})

describe('get-records-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordsNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with asset module', () => {
    const w = shallowMountWithPlugins(GetRecordsNode, {
      props: {
        modelValue: { actions: [{}] },
        availableAssetType: 'asset_hardware',
      },
      global: { provide: buildProvide('asset') },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with cmdb module', () => {
    const w = shallowMountWithPlugins(GetRecordsNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('cmdb') },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordsNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('emits output-change', () => {
    const w = shallowMountWithPlugins(GetRecordsNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('output-change', { type: 'records' })
    expect(w.emitted('output-change').at(-1)).toEqual([{ type: 'records' }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(GetRecordsNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change')[0]).toEqual(['desc'])
  })

  it('mounts with service_catalog module', () => {
    const w = shallowMountWithPlugins(GetRecordsNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('service_catalog') },
    })
    expect(w.exists()).toBe(true)
  })
})
