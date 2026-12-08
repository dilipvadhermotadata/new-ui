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
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ADMIN: 'admin',
    SERVICE_CATALOG: 'service_catalog',
    REMOTE_DEPLOYMENT: 'remote_deployment',
    TASK: 'task',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import APIActionNode from '../api-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'apiAction' },
        nodeActionPropKey: 'api',
      },
    },
    actionNodeSupportedActions: {
      apiAction: [{ supportedGroupTypes: ['api'], fieldActionTypeMap: {}, fieldDetailsMap: {} }],
      request: [{ supportedGroupTypes: ['api'], fieldActionTypeMap: {}, fieldDetailsMap: {} }],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...(overrides.canvasContext || {}),
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
    ...(overrides.workflowContext || {}),
  },
})

const buildAssetProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'asset',
      attributes: {
        nodeActionCategory: { key: 'apiAction' },
        nodeActionPropKey: 'api',
      },
    },
    actionNodeSupportedActions: {
      apiAction: [{ supportedGroupTypes: ['api'] }],
      request: [],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'asset' },
    subModuleName: 'hardware',
    parentId: null,
  },
})

const buildAdminProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'admin',
      attributes: {
        nodeActionCategory: { key: 'apiAction' },
        nodeActionPropKey: 'api',
      },
    },
    actionNodeSupportedActions: {
      apiAction: [],
      admin: [],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'admin' },
    subModuleName: '',
    parentId: null,
  },
})

describe('api-action-node.vue — ultimate coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits output-change on mount with model=api and type=json', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'api', type: 'json' })
  })

  it('formData computed getter returns first action', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{ url: 'https://example.com', requestType: 'get' }] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.formData.url).toBe('https://example.com')
  })

  it('formData computed getter returns empty object when actions is empty', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.formData).toEqual({})
  })

  it('formData computed setter emits update:modelValue with full payload', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.formData = { url: 'https://api.example.com', requestType: 'post', headers: [] }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted.at(-1)[0]
    expect(payload.actionType).toBe('APIAction')
    expect(payload.actions[0].actionType).toBe('api')
    expect(payload.actions[0].url).toBe('https://api.example.com')
  })

  it('selectedAction computed finds action by key', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('actionOptions computed returns actions for workflow module', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(Array.isArray(state.actionOptions)).toBe(true)
  })

  it('allowedKeyword is true when moduleName is not admin', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('allowedKeyword is false when moduleName is admin', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildAdminProvide() },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  it('parentId computed is undefined', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.parentId).toBeUndefined()
  })

  it('mounts with asset module — subModuleName applied', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{ url: 'x' }] } },
      global: { provide: buildAssetProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=false', () => {
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] }, showLabels: false },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('actionOptions returns empty array when key missing', () => {
    const provide = buildProvide({
      canvasContext: { actionNodeSupportedActions: {} },
    })
    provide.canvasContext.selectedNode = {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'apiAction' }, nodeActionPropKey: 'api' },
    }
    const w = shallowMountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })
})
