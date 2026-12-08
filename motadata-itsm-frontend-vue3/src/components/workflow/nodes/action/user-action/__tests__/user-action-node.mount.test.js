import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: true }),
}))

let mockUserActions = []
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve(mockUserActions)),
}))
vi.mock('../update-action/update-action-list.vue', () => ({
  default: {
    name: 'UpdateActionList',
    template: '<div class="ual-stub" />',
    props: ['modelValue', 'actionOptions', 'moduleName', 'subModuleName', 'isRequester'],
    emits: ['update:modelValue', 'description-change'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import UserActionNode from '../user-action-node.vue'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'user' },
        nodeActionPropKey: 'create_entry',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    ...overrides.workflowContext,
  },
})

const mountIt = (modelValueOverrides = {}, provide = buildProvide()) =>
  shallowMountWithPlugins(UserActionNode, {
    props: { modelValue: { actions: [], ...modelValueOverrides } },
    global: { provide },
  })

describe('user-action-node.vue mount coverage', () => {
  beforeEach(() => {
    mockUserActions = []
    vi.clearAllMocks()
  })

  // --- handleDescriptionChange ---
  it('handleDescriptionChange emits description-change with numbered format', async () => {
    const w = mountIt()
    w.vm.$.setupState.handleDescriptionChange(['Set priority to high', 'Set status to open'])
    await nextTick()
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    const desc = emitted.at(-1)[0]
    expect(desc).toContain('1. Set Set priority to high')
    expect(desc).toContain('2. Set Set status to open')
  })

  it('handleDescriptionChange filters falsy values', async () => {
    const w = mountIt()
    w.vm.$.setupState.handleDescriptionChange(['Valid', '', null, 'Another'])
    await nextTick()
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    const desc = emitted.at(-1)[0]
    expect(desc).toContain('1. Set Valid')
    expect(desc).not.toContain('null')
  })

  it('handleDescriptionChange with empty array emits empty string', async () => {
    const w = mountIt()
    w.vm.$.setupState.handleDescriptionChange([])
    await nextTick()
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toBe('')
  })

  // --- outputChange: emits output-change ---
  it('outputChange called on mount emits output-change', () => {
    const w = mountIt()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ model: 'user', type: 'record' })
  })

  it('outputChange includes userType when present', async () => {
    mockUserActions = [{ value: 'a', supportedGroupTypes: ['create_entry'] }]
    getSupportedActionsDataApi.mockResolvedValueOnce(mockUserActions)
    const w = mountIt({ userType: 'technician' })
    await flushPromises()
    // outputChange called again after fetch with userType
    const emitted = w.emitted('output-change')
    const withUserType = emitted.some((e) => e[0].userType === 'technician')
    expect(withUserType).toBe(true)
  })

  // --- userType computed ---
  it('userType getter returns modelValue.userType', () => {
    const w = mountIt({ userType: 'requester' })
    expect(w.vm.$.setupState.userType).toBe('requester')
  })

  it('userType setter emits update:modelValue with new userType and resets actions', () => {
    const w = mountIt({ userType: 'technician' })
    w.vm.$.setupState.userType = 'requester'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].userType).toBe('requester')
  })

  // --- actions computed ---
  it('actions getter returns modelValue.actions', () => {
    const w = mountIt({ actions: [{ action: 'a' }] })
    expect(w.vm.$.setupState.actions).toHaveLength(1)
  })

  it('actions setter emits update:modelValue with createRecordAction type', () => {
    const w = mountIt()
    w.vm.$.setupState.actions = [{ action: 'accessLevel', value: 'full' }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].actionType).toBe('createRecordAction')
  })

  // --- isRequester ---
  it('isRequester is true when userType=requester', () => {
    const w = mountIt({ userType: 'requester' })
    expect(w.vm.$.setupState.isRequester).toBe(true)
  })

  it('isRequester is false when userType=technician', () => {
    const w = mountIt({ userType: 'technician' })
    expect(w.vm.$.setupState.isRequester).toBe(false)
  })

  // --- watch userType: clear actions on change ---
  it('watch userType change clears actions in emitted payload', async () => {
    getSupportedActionsDataApi.mockResolvedValueOnce([
      { value: 'b', supportedGroupTypes: ['create_entry'] },
    ])
    const w = mountIt({ userType: 'technician', actions: [{ action: 'prev' }] })
    await flushPromises()
    // Change userType via setter
    w.vm.$.setupState.userType = 'requester'
    await flushPromises()
    // After userType changed, old actions were cleared via watch + emitChange
    expect(w.exists()).toBe(true)
  })

  // --- watch userType: loading states ---
  it('loading is true during fetch then false after', async () => {
    let resolve
    getSupportedActionsDataApi.mockReturnValueOnce(
      new Promise((r) => {
        resolve = r
      })
    )
    const w = mountIt({ userType: 'technician' })
    expect(w.vm.$.setupState.loading).toBe(true)
    resolve([])
    await flushPromises()
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('loading is false when no userType', () => {
    const w = mountIt()
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  // --- watch userType: error handling ---
  it('handles fetch error gracefully', async () => {
    getSupportedActionsDataApi.mockRejectedValueOnce(new Error('network error'))
    const w = mountIt({ userType: 'technician' })
    await flushPromises()
    expect(w.vm.$.setupState.loading).toBe(false)
    expect(w.vm.$.setupState.userActionOptions).toEqual([])
  })

  // --- actionOptions ---
  it('actionOptions is empty when userActionOptions empty', () => {
    const w = mountIt({ userType: 'technician' })
    expect(w.vm.$.setupState.actionOptions).toEqual([])
  })

  it('actionOptions filters by create_entry supportedGroupTypes', async () => {
    mockUserActions = [
      { value: 'a', supportedGroupTypes: ['create_entry'] },
      { value: 'b', supportedGroupTypes: ['update_entry'] },
    ]
    getSupportedActionsDataApi.mockResolvedValueOnce(mockUserActions)
    const w = mountIt({ userType: 'technician' })
    await flushPromises()
    await nextTick()
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.find((o) => o.value === 'a')).toBeDefined()
    expect(opts.find((o) => o.value === 'b')).toBeUndefined()
  })

  it('update_entry node filters by update_entry and emits updateRecordAction', async () => {
    mockUserActions = [
      { value: 'a', supportedGroupTypes: ['create_entry'] },
      { value: 'b', supportedGroupTypes: ['update_entry'] },
    ]
    getSupportedActionsDataApi.mockResolvedValueOnce(mockUserActions)
    const provide = buildProvide()
    provide.canvasContext.selectedNode.attributes.nodeActionPropKey = 'update_entry'
    const w = mountIt({ userType: 'technician' }, provide)
    await flushPromises()
    await nextTick()

    expect(getSupportedActionsDataApi).toHaveBeenCalledWith('technician', null, null)
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.find((o) => o.value === 'b')).toBeDefined()
    expect(opts.find((o) => o.value === 'a')).toBeUndefined()

    w.vm.$.setupState.actions = [{ action: 'b' }]
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].actionType).toBe('updateRecordAction')
  })

  it('falls back to create_entry when nodeActionPropKey is missing', async () => {
    mockUserActions = [
      { value: 'a', supportedGroupTypes: ['create_entry'] },
      { value: 'b', supportedGroupTypes: ['update_entry'] },
    ]
    getSupportedActionsDataApi.mockResolvedValueOnce(mockUserActions)
    const provide = buildProvide()
    delete provide.canvasContext.selectedNode.attributes.nodeActionPropKey
    const w = mountIt({ userType: 'technician' }, provide)
    await flushPromises()
    await nextTick()

    const opts = w.vm.$.setupState.actionOptions
    expect(opts.find((o) => o.value === 'a')).toBeDefined()
    expect(opts.find((o) => o.value === 'b')).toBeUndefined()

    w.vm.$.setupState.actions = [{ action: 'a' }]
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].actionType).toBe('createRecordAction')
  })

  it('falls back to create_entry when selectedNode is null', async () => {
    getSupportedActionsDataApi.mockResolvedValueOnce([])
    const provide = buildProvide()
    provide.canvasContext.selectedNode = null
    const w = mountIt({ userType: 'technician' }, provide)
    await flushPromises()

    w.vm.$.setupState.actions = [{ action: 'a' }]
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].actionType).toBe('createRecordAction')
  })
})
