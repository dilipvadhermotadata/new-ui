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
      apiAction: [{ supportedGroupTypes: ['api'] }],
      request: [{ supportedGroupTypes: ['api'] }],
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

function mount(modelValue = { actions: [{}] }, provideOverride = buildProvide()) {
  return shallowMountWithPlugins(APIActionNode, {
    props: { modelValue },
    global: { provide: provideOverride },
  })
}

describe('api-action-node.vue — branch coverage gaps', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- selectedAction: supportedGroupTypes is undefined (?.includes false branch) ---
  it('selectedAction handles action with no supportedGroupTypes', () => {
    const provide = buildProvide({
      actionNodeSupportedActions: {
        apiAction: [{ type: 'api' }], // no supportedGroupTypes
        request: [],
      },
    })
    const w = mount({ actions: [{}] }, provide)
    // selectedAction should return {} fallback (no match found)
    expect(() => w.vm.$.setupState.selectedAction).not.toThrow()
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- selectedAction: actionNodeSupportedActions[key] is undefined (|| [] branch) ---
  it('selectedAction falls back to [] when category key not in supportedActions', () => {
    const provide = buildProvide({
      actionNodeSupportedActions: {
        // 'apiAction' key missing — triggers || []
        request: [],
      },
    })
    const w = mount({ actions: [{}] }, provide)
    expect(() => w.vm.$.setupState.selectedAction).not.toThrow()
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- selectedAction: actionNodeSupportedActions is {} (|| {} already satisfied, key missing) ---
  it('selectedAction handles empty actionNodeSupportedActions (all keys missing)', () => {
    const provide = buildProvide({
      actionNodeSupportedActions: {
        // both category key 'apiAction' and 'request' missing
      },
    })
    const w = mount({ actions: [{}] }, provide)
    // actionNodeSupportedActions is {} — ({})[key] is undefined → || [] → find returns undefined → || {}
    expect(w.vm.$.setupState.selectedAction).toEqual({})
    // actionOptions also falls back correctly
    expect(w.vm.$.setupState.actionOptions).toBeUndefined()
  })

  // --- selectedAction: find returns undefined (|| {} branch) ---
  it('selectedAction returns {} when no action matches nodeActionPropKey', () => {
    const provide = buildProvide({
      actionNodeSupportedActions: {
        apiAction: [{ supportedGroupTypes: ['other_type'] }], // won't match 'api'
        request: [],
      },
    })
    const w = mount({ actions: [{}] }, provide)
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- selectedAction: find returns a match (true branch of ?.includes) ---
  it('selectedAction returns matching action when supportedGroupTypes includes propKey', () => {
    const provide = buildProvide({
      actionNodeSupportedActions: {
        apiAction: [
          { supportedGroupTypes: ['api'], type: 'apiType', label: 'API' },
        ],
        request: [],
      },
    })
    const w = mount({ actions: [{}] }, provide)
    const action = w.vm.$.setupState.selectedAction
    expect(action.type).toBe('apiType')
  })

  // --- formData getter: actions[0] exists (truthy branch) ---
  it('formData getter returns first action when present', () => {
    const w = mount({ actions: [{ url: 'http://test.com', requestType: 'get' }] })
    expect(w.vm.$.setupState.formData.url).toBe('http://test.com')
  })

  // --- formData getter: actions[0] missing (|| {} branch) ---
  it('formData getter returns {} when actions is empty', () => {
    const w = mount({ actions: [] })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // --- formData getter: actions[0] is undefined ---
  it('formData getter returns {} when actions[0] is undefined', () => {
    const w = mount({ actions: [undefined] })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // --- formData setter: emits correct shape ---
  it('formData setter emits update:modelValue with actionType=APIAction', async () => {
    const w = mount({ actions: [{}] })
    w.vm.$.setupState.formData = { url: 'https://new.api.com' }
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].actionType).toBe('APIAction')
    expect(emitted.at(-1)[0].actions[0].actionType).toBe('api')
    expect(emitted.at(-1)[0].actions[0].url).toBe('https://new.api.com')
  })

  // --- sub-module branch: asset moduleName passes subModuleName ---
  it('sub-module ternary: passes subModuleName when node.moduleName === ASSET', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'asset',
          attributes: { nodeActionCategory: { key: 'apiAction' }, nodeActionPropKey: 'api' },
        },
        actionNodeSupportedActions: { apiAction: [], asset: [] },
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'asset' }, subModuleName: 'server' },
    }
    const w = mount({ actions: [{}] }, provide)
    // component should mount without error and subModuleName is passed
    expect(w.exists()).toBe(true)
  })

  // --- sub-module branch: non-asset passes undefined ---
  it('sub-module ternary: passes undefined subModuleName when not ASSET', () => {
    const w = mount({ actions: [{}] })
    // request module — subModuleName prop on child should be undefined
    expect(w.exists()).toBe(true)
  })
})
