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

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'userAction' }, nodeActionPropKey: 'create_user' },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const mountIt = (modelValueOverrides = {}) =>
  shallowMountWithPlugins(UserActionNode, {
    props: { modelValue: { actions: [], ...modelValueOverrides } },
    global: { provide: buildProvide() },
  })

describe('user-action-node.vue deep coverage', () => {
  beforeEach(() => {
    mockUserActions = []
    vi.clearAllMocks()
  })

  // --- userType computed ---
  it('userType getter returns modelValue.userType', () => {
    const w = mountIt({ userType: 'technician' })
    expect(w.vm.$.setupState.userType).toBe('technician')
  })

  it('userType setter emits update:modelValue with new userType', () => {
    const w = mountIt({ userType: 'technician' })
    w.vm.$.setupState.userType = 'requester'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].userType).toBe('requester')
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
    expect(emitted[emitted.length - 1][0].actionType).toBe('createRecordAction')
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

  it('isRequester is false when userType is undefined', () => {
    const w = mountIt()
    expect(w.vm.$.setupState.isRequester).toBe(false)
  })

  // --- actionOptions ---
  it('actionOptions is empty when no userType', () => {
    const w = mountIt()
    expect(w.vm.$.setupState.actionOptions).toEqual([])
  })

  it('actionOptions is empty when userActionOptions is empty', () => {
    const w = mountIt({ userType: 'technician' })
    expect(w.vm.$.setupState.actionOptions).toEqual([])
  })

  it('actionOptions filters by create_entry supportedGroupTypes', async () => {
    mockUserActions = [
      { value: 'a', supportedGroupTypes: ['create_entry'] },
      { value: 'b', supportedGroupTypes: ['update_entry'] },
    ]
    const { getSupportedActionsDataApi } =
      await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockResolvedValueOnce(mockUserActions)

    const w = mountIt({ userType: 'technician' })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.every((a) => a.supportedGroupTypes.includes('create_entry'))).toBe(true)
  })

  // --- outputChange ---
  it('outputChange emits output-change with model user', () => {
    const w = mountIt()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].model).toBe('user')
    expect(emitted[0][0].type).toBe('record')
  })

  it('outputChange includes userType when set', () => {
    const w = mountIt({ userType: 'requester' })
    const emitted = w.emitted('output-change')
    expect(emitted[0][0].userType).toBe('requester')
  })

  it('outputChange excludes userType when not set', () => {
    const w = mountIt()
    const emitted = w.emitted('output-change')
    expect(emitted[0][0].userType).toBeUndefined()
  })

  // --- handleDescriptionChange ---
  it('handleDescriptionChange emits description-change with numbered list', () => {
    const w = mountIt()
    w.vm.$.setupState.handleDescriptionChange(['Set priority', 'Set status'])
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toContain('1.')
    expect(emitted[emitted.length - 1][0]).toContain('2.')
  })

  it('handleDescriptionChange filters nulls', () => {
    const w = mountIt()
    w.vm.$.setupState.handleDescriptionChange([null, 'Set priority', undefined])
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).not.toContain('null')
  })

  it('handleDescriptionChange with empty array emits empty string', () => {
    const w = mountIt()
    w.vm.$.setupState.handleDescriptionChange([])
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).toBe('')
  })

  // --- watcher: userType changes ---
  it('watcher fetches new actions when userType changes', async () => {
    const { getSupportedActionsDataApi } =
      await import('@modules/advanced-workflow/advanced-workflow-api')
    mockUserActions = [{ value: 'x', supportedGroupTypes: ['create_entry'] }]
    getSupportedActionsDataApi.mockResolvedValue(mockUserActions)

    const w = mountIt({ userType: 'technician' })
    await w.setProps({ modelValue: { actions: [], userType: 'requester' } })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(getSupportedActionsDataApi).toHaveBeenCalled()
  })

  it('watcher resets actions when userType changes to different value', async () => {
    const { getSupportedActionsDataApi } =
      await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockResolvedValue([])

    const w = mountIt({ userType: 'technician', actions: [{ action: 'a' }] })
    await new Promise((r) => setTimeout(r, 10))
    await w.setProps({ modelValue: { actions: [{ action: 'a' }], userType: 'requester' } })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    // Should emit an actions:[] reset
    const emitted = w.emitted('update:modelValue') || []
    const hasReset = emitted.some((e) => Array.isArray(e[0].actions) && e[0].actions.length === 0)
    expect(hasReset).toBe(true)
  })
})
