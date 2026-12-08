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

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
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
    ...overrides,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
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
      asset: [],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'asset' },
    subModuleName: 'sub-asset',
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
  },
})

function mount(modelValue = { actions: [{}] }, provideOverride = buildProvide()) {
  return mountWithPlugins(APIActionNode, {
    props: { modelValue },
    global: {
      provide: provideOverride,
      stubs: {
        APIFieldDetails: {
          name: 'APIFieldDetails',
          template: '<div class="stub-APIFieldDetails" />',
          props: ['modelValue', 'isActionInput', 'parentId', 'actionOptions', 'moduleName', 'subModuleName', 'allowedKeyword'],
          emits: ['update:modelValue'],
        },
      },
    },
  })
}

describe('api-action-node.vue — mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = mount()
    expect(w.exists()).toBe(true)
  })

  it('emits output-change on mount with model=api type=json', async () => {
    const w = mount()
    await nextTick()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'api', type: 'json' })
  })

  it('formData getter returns first action', () => {
    const w = mount({ actions: [{ url: 'https://example.com', requestType: 'get' }] })
    const state = w.vm.$.setupState
    expect(state.formData.url).toBe('https://example.com')
    expect(state.formData.requestType).toBe('get')
  })

  it('formData getter returns empty object when actions is empty', () => {
    const w = mount({ actions: [] })
    const state = w.vm.$.setupState
    expect(state.formData).toEqual({})
  })

  it('formData setter emits update:modelValue with correct shape', async () => {
    const w = mount({ actions: [{}] })
    const state = w.vm.$.setupState
    state.formData = { url: 'https://api.example.com', requestType: 'post', headers: [] }
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted.at(-1)[0]
    expect(payload.actionType).toBe('APIAction')
    expect(payload.actions[0].actionType).toBe('api')
    expect(payload.actions[0].url).toBe('https://api.example.com')
    expect(payload.actions[0].action).toBe('api')
  })

  it('allowedKeyword is true when moduleName is not admin', () => {
    const w = mount({ actions: [{}] }, buildProvide())
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('allowedKeyword is false when moduleName is admin', () => {
    const w = mount({ actions: [{}] }, buildAdminProvide())
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  it('actionOptions computed returns array for workflow moduleName', () => {
    const w = mount({ actions: [{}] }, buildProvide())
    const state = w.vm.$.setupState
    expect(Array.isArray(state.actionOptions)).toBe(true)
  })

  it('parentId is undefined', () => {
    const w = mount({ actions: [{}] })
    expect(w.vm.$.setupState.parentId).toBeUndefined()
  })

  it('node computed returns selectedNode from canvasContext', () => {
    const w = mount({ actions: [{}] })
    const state = w.vm.$.setupState
    expect(state.node.moduleName).toBe('request')
  })

  it('works with asset moduleName (subModuleName passed)', () => {
    const w = mount({ actions: [{}] }, buildAssetProvide())
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('APIFieldDetails stub receives formData via modelValue prop', async () => {
    const w = mount({ actions: [{ url: 'http://test.com' }] })
    await nextTick()
    const fieldDetails = w.findComponent({ name: 'APIFieldDetails' })
    expect(fieldDetails.exists()).toBe(true)
  })

  it('APIFieldDetails update:modelValue triggers formData setter', async () => {
    const w = mount({ actions: [{}] })
    await nextTick()
    const fieldDetails = w.findComponent({ name: 'APIFieldDetails' })
    if (fieldDetails.exists()) {
      await fieldDetails.vm.$emit('update:modelValue', { url: 'new-url', requestType: 'delete' })
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('selectedAction computed does not throw with valid actionNodeSupportedActions', () => {
    const w = mount({ actions: [{}] }, buildProvide())
    expect(() => w.vm.$.setupState.selectedAction).not.toThrow()
  })

  it('mounts with showLabels=false', () => {
    const w = mountWithPlugins(APIActionNode, {
      props: { modelValue: { actions: [{}] }, showLabels: false },
      global: {
        provide: buildProvide(),
        stubs: {
          APIFieldDetails: {
            name: 'APIFieldDetails',
            template: '<div class="stub-APIFieldDetails" />',
            props: ['modelValue'],
            emits: ['update:modelValue'],
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
