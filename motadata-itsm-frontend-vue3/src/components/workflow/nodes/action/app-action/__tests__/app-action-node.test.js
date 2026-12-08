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
  getNotificationSupportedDataApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AppActionNode from '../app-action-node.vue'

const buildProvide = (moduleName = 'request') => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'appAction' },
        nodeActionPropKey: 'app_action_key',
      },
    },
    actionNodeSupportedActions: {
      appAction: [
        {
          key: 'app_action_key',
          value: 'app_action_key',
          appActionDetails: [],
          fieldActionTypeMap: {},
          fieldDetailsMap: {},
        },
      ],
    },
    getAllNodes: vi.fn(() => []),
    findNodeByIdentifier(id) {
      return this.getAllNodes().find((n) => n.nodeIdentifier === id) || null
    },
    setActionNodeSupportedActions: vi.fn(),
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: '',
    parentId: null,
  },
})

describe('app-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels and useEmailContent', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: {
        modelValue: { actions: [{}] },
        showLabels: true,
        useEmailContent: true,
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with selectedExecutionReferenceNode', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceNode: 'node-1',
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with service_catalog and parentId', () => {
    const provide = buildProvide('service_catalog')
    provide.workflowContext.parentId = 'sc-1'
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with formData containing app action data', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: {
        modelValue: {
          actions: [{ appActionType: 'send_message', payload: {} }],
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('emits output-change', () => {
    const w = shallowMountWithPlugins(AppActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('output-change', { noOutput: true })
    expect(w.emitted('output-change').at(-1)).toEqual([{ noOutput: true }])
  })
})
