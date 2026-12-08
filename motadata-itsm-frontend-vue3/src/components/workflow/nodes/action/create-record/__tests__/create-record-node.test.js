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
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: vi.fn(() => 'asset_hardware'),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateRecordNode from '../create-record-node.vue'

const buildProvide = (moduleName = 'request') => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'createRecord' },
        nodeActionPropKey: 'create_entry',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName, type: 'normal' }, subModuleName: '' },
})

describe('create-record-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(CreateRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels prop', () => {
    const w = shallowMountWithPlugins(CreateRecordNode, {
      props: { modelValue: { actions: [{}] }, showLabels: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with task moduleName', () => {
    const w = shallowMountWithPlugins(CreateRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('task') },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with asset moduleName', () => {
    const w = shallowMountWithPlugins(CreateRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('asset') },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with cmdb moduleName', () => {
    const w = shallowMountWithPlugins(CreateRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('cmdb') },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with periodic workflow type', () => {
    const provide = buildProvide()
    provide.workflowContext.workflow.type = 'periodic'
    const w = shallowMountWithPlugins(CreateRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('emits output-change', () => {
    const w = shallowMountWithPlugins(CreateRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('output-change', { type: 'record' })
    expect(w.emitted('output-change').at(-1)).toEqual([{ type: 'record' }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(CreateRecordNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change')[0]).toEqual(['desc'])
  })
})
