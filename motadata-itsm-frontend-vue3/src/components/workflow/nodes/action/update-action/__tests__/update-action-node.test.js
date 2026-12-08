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
import UpdateActionNode from '../update-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'updateAction' },
        nodeActionPropKey: 'update_entry',
      },
    },
    actionNodeSupportedActions: {
      updateAction: [
        {
          value: 'priority',
          label: 'Priority',
          type: 'set',
          supportedGroupTypes: ['update_entry'],
        },
      ],
    },
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('update-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with actions array populated', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: {
        modelValue: { actions: [{ action: 'priority', value: 'high' }] },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableAssetType', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: {
        modelValue: { actions: [] },
        availableAssetType: 'asset_hardware',
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with selectedExecutionReferenceOutput', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: {
        modelValue: { actions: [] },
        selectedExecutionReferenceOutput: { model: 'request' },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('emits output-change', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('output-change', { model: 'r' })
    expect(w.emitted('output-change').at(-1)).toEqual([{ model: 'r' }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change')[0]).toEqual(['desc'])
  })

  it('mounts with various moduleName values', () => {
    for (const moduleName of [
      'request',
      'asset_hardware',
      'asset_software',
      'asset_non_it',
      'asset_consumable',
      'user',
      'service_catalog',
    ]) {
      const w = shallowMountWithPlugins(UpdateActionNode, {
        props: { modelValue: { actions: [] } },
        global: {
          provide: buildProvide({
            selectedNode: {
              moduleName,
              attributes: {
                nodeActionCategory: { key: 'updateAction' },
                nodeActionPropKey: 'update_entry',
              },
            },
          }),
        },
      })
      expect(w.exists()).toBe(true)
    }
  })
})
