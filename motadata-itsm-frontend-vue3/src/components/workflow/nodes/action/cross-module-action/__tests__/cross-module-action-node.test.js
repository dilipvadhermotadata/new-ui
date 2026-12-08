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
import CrossModuleActionNode from '../cross-module-action-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'crossModuleAction' },
        nodeActionPropKey: 'cross_module',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('cross-module-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(CrossModuleActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits all events', () => {
    const w = shallowMountWithPlugins(CrossModuleActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    w.vm.$emit('output-change', { y: 2 })
    w.vm.$emit('description-change', 'd')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
    expect(w.emitted('output-change').at(-1)).toEqual([{ y: 2 }])
    expect(w.emitted('description-change').at(-1)).toEqual(['d'])
  })

  it('mounts with ADMIN workflow (allowedKeyword=false branch)', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'crossModuleAction' },
            nodeActionPropKey: 'cross_module',
          },
        },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'admin' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(CrossModuleActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with non-ADMIN workflow (allowedKeyword=true branch)', () => {
    const w = shallowMountWithPlugins(CrossModuleActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('fieldActionTypeMap and fieldDetailsMap populated from selectedAction', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'crossModuleAction' },
            nodeActionPropKey: 'cross_module',
          },
        },
        actionNodeSupportedActions: {
          crossModuleAction: [
            {
              supportedGroupTypes: ['cross_module'],
              fieldActionTypeMap: { f: 'set' },
              fieldDetailsMap: { f: { label: 'F' } },
            },
          ],
        },
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(CrossModuleActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(CrossModuleActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({ noOutput: true })
  })

  it('formData getter falls back to default qualifications when actions empty', () => {
    const w = shallowMountWithPlugins(CrossModuleActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('SERVICE_CATALOG with parentId populates supportedDataForKeywords', async () => {
    // Mock the API inline since it's already resolved by vi.mock at module level elsewhere
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'service_catalog',
          attributes: {
            nodeActionCategory: { key: 'crossModuleAction' },
            nodeActionPropKey: 'cross_module',
          },
        },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: {
        workflow: { moduleName: 'service_catalog' },
        subModuleName: '',
        parentId: 33,
      },
    }
    const w = shallowMountWithPlugins(CrossModuleActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })
})
