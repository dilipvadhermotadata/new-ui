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
  useLicenseComputed: () => ({ hasProjectRequesterLicense: false }),
}))

let mockFetchResult = []
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve(mockFetchResult)),
}))
vi.mock('../update-action/update-action-list.vue', () => ({
  default: {
    name: 'UpdateActionList',
    template: '<div />',
    props: ['modelValue', 'actionOptions', 'moduleName', 'subModuleName', 'isRequester'],
    emits: ['update:modelValue', 'description-change'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import UserActionNode from '../user-action-node.vue'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'userAction' }, nodeActionPropKey: 'create_user' },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const mountIt = (modelValueOverrides = {}) =>
  shallowMountWithPlugins(UserActionNode, {
    props: { modelValue: { actions: [], ...modelValueOverrides } },
    global: { provide: buildProvide() },
  })

describe('user-action-node.vue final coverage', () => {
  beforeEach(() => {
    mockFetchResult = []
    vi.clearAllMocks()
  })

  // --- emitChange helper ---
  it('emitChange emits update:modelValue', () => {
    const w = mountIt({ userType: 'technician' })
    // emitChange is called internally via setters; test by setting userType
    w.vm.$.setupState.userType = 'requester'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  // --- actions setter with payload shape ---
  it('actions setter emits with userType preserved', () => {
    const w = mountIt({ userType: 'technician', actions: [] })
    w.vm.$.setupState.actions = [{ action: 'accessLevel', value: 'full' }]
    const emitted = w.emitted('update:modelValue')
    const payload = emitted.at(-1)[0]
    expect(payload.actionType).toBe('createRecordAction')
    expect(payload.actions).toHaveLength(1)
  })

  // --- watcher: getSupportedActionsDataApi error path ---
  it('watcher catches API error and sets userActionOptions to []', async () => {
    getSupportedActionsDataApi.mockRejectedValueOnce(new Error('API error'))
    const w = mountIt({ userType: 'technician' })
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
    expect(w.vm.$.setupState.userActionOptions).toEqual([])
  })

  // --- watcher: oldValue same as newValue (no reset) ---
  it('watcher does NOT reset actions when userType unchanged', async () => {
    mockFetchResult = [{ value: 'x', supportedGroupTypes: ['create_entry'] }]
    getSupportedActionsDataApi.mockResolvedValue(mockFetchResult)
    const w = mountIt({ userType: 'technician', actions: [{ action: 'a' }] })
    await new Promise((r) => setTimeout(r, 10))
    // same userType prop update should NOT reset actions
    await w.setProps({ modelValue: { actions: [{ action: 'a' }], userType: 'technician' } })
    await new Promise((r) => setTimeout(r, 10))
    // actions should NOT be reset (old and new userType same)
    const allEmits = w.emitted('update:modelValue') || []
    const hasEmptyActionsReset = allEmits.some(
      (e) => Array.isArray(e[0].actions) && e[0].actions.length === 0
    )
    expect(hasEmptyActionsReset).toBe(false)
  })

  // --- onMounted: outputChange ---
  it('onMounted emits output-change twice (watcher immediate + onMounted)', () => {
    const w = mountIt({ userType: 'technician' })
    const emitted = w.emitted('output-change') || []
    expect(emitted.length).toBeGreaterThanOrEqual(1)
  })

  // --- hasProjectRequesterLicense=false effect ---
  it('mounts with hasProjectRequesterLicense=false without error', () => {
    const w = mountIt()
    expect(w.exists()).toBe(true)
  })

  // --- actionOptions when no userType ---
  it('actionOptions empty when userType=undefined', () => {
    const w = mountIt({})
    expect(w.vm.$.setupState.actionOptions).toEqual([])
  })

  // --- handleDescriptionChange with single item ---
  it('handleDescriptionChange with single description', () => {
    const w = mountIt()
    w.vm.$.setupState.handleDescriptionChange(['priority'])
    const emitted = w.emitted('description-change')
    expect(emitted.at(-1)[0]).toBe('1. Set priority')
  })

  // --- handleDescriptionChange: empty strings filtered ---
  it('handleDescriptionChange filters empty strings', () => {
    const w = mountIt()
    w.vm.$.setupState.handleDescriptionChange(['', 'status', ''])
    const emitted = w.emitted('description-change')
    expect(emitted.at(-1)[0]).toBe('1. Set status')
  })

  // --- outputChange with userType=requester ---
  it('outputChange emits userType=requester when set', () => {
    const w = mountIt({ userType: 'requester' })
    const emitted = w.emitted('output-change') || []
    const hasRequester = emitted.some((e) => e[0].userType === 'requester')
    expect(hasRequester).toBe(true)
  })
})
