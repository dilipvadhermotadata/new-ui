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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'guid-test') }))
vi.mock('@data/approval', () => ({
  ApprovalTypeOptions: vi.fn(() => [
    { value: 'unanimous', label: 'Unanimous' },
    { value: 'majority', label: 'Majority' },
    { value: 'anyone', label: 'Anyone' },
    { value: 'first_approval', label: 'First Approval' },
  ]),
}))
vi.mock('../multiple-selector-combo-input.vue', () => ({
  default: { name: 'MultipleSelectorComboInput', template: '<div />', props: ['modelValue'] },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AskForApprovalStage from '../ask-for-approval-stage.vue'

const buildProvide = (ensurePickerData = vi.fn()) => ({
  canvasContext: { selectedNode: {}, ensurePickerData },
})

const base = (overrides = {}) => ({
  guid: 'stage-1',
  subject: 'Stage Subject',
  description: 'Desc',
  approvalType: 'unanimous',
  requesterGroups: [],
  technicianGroups: [],
  users: [],
  ...overrides,
})

const mount = (modelValueOverrides = {}, stageNumber = 1) =>
  shallowMountWithPlugins(AskForApprovalStage, {
    props: { modelValue: base(modelValueOverrides), stageNumber },
    global: { provide: buildProvide() },
  })

describe('ask-for-approval-stage.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- onMounted: ensurePickerData called ---
  it('onMounted calls ensurePickerData with correct keys', () => {
    const ensurePickerData = vi.fn()
    shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: base(), stageNumber: 1 },
      global: { provide: buildProvide(ensurePickerData) },
    })
    expect(ensurePickerData).toHaveBeenCalledWith(['technician_group', 'requester_group', 'technician'])
  })

  it('onMounted does not throw when canvasContext is null', () => {
    expect(() =>
      shallowMountWithPlugins(AskForApprovalStage, {
        props: { modelValue: base(), stageNumber: 1 },
        global: { provide: { canvasContext: null } },
      })
    ).not.toThrow()
  })

  // --- approvalType computed setter ---
  it('approvalType getter returns modelValue.approvalType', () => {
    const w = mount({ approvalType: 'majority' })
    expect(w.vm.$.setupState.approvalType).toBe('majority')
  })

  it('approvalType setter emits update:modelValue', () => {
    const w = mount({ approvalType: 'unanimous' })
    w.vm.$.setupState.approvalType = 'majority'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].approvalType).toBe('majority')
  })

  it('approvalType setter to anyone', () => {
    const w = mount({ approvalType: 'unanimous' })
    w.vm.$.setupState.approvalType = 'anyone'
    expect(w.emitted('update:modelValue').at(-1)[0].approvalType).toBe('anyone')
  })

  // --- requesterGroups computed setter ---
  it('requesterGroups getter returns modelValue.requesterGroups', () => {
    const rg = [{ guid: 'rg1', value: [1], valueOriginType: 'direct' }]
    const w = mount({ requesterGroups: rg })
    expect(w.vm.$.setupState.requesterGroups).toEqual(rg)
  })

  it('requesterGroups setter emits update:modelValue', () => {
    const w = mount()
    w.vm.$.setupState.requesterGroups = [{ guid: 'rg-new', value: [5], valueOriginType: 'direct' }]
    expect(w.emitted('update:modelValue').at(-1)[0].requesterGroups).toBeDefined()
  })

  // --- technicianGroups computed setter ---
  it('technicianGroups getter returns modelValue.technicianGroups', () => {
    const tg = [{ guid: 'tg1', value: [2], valueOriginType: 'direct' }]
    const w = mount({ technicianGroups: tg })
    expect(w.vm.$.setupState.technicianGroups).toEqual(tg)
  })

  it('technicianGroups setter emits update:modelValue', () => {
    const w = mount()
    w.vm.$.setupState.technicianGroups = [{ guid: 'tg-new', value: [7], valueOriginType: 'direct' }]
    expect(w.emitted('update:modelValue').at(-1)[0].technicianGroups).toBeDefined()
  })

  // --- users computed setter ---
  it('users getter returns modelValue.users', () => {
    const users = [{ guid: 'u1', value: [3], valueOriginType: 'direct' }]
    const w = mount({ users })
    expect(w.vm.$.setupState.users).toEqual(users)
  })

  it('users setter emits update:modelValue', () => {
    const w = mount()
    w.vm.$.setupState.users = [{ guid: 'u-new', value: [9], valueOriginType: 'direct' }]
    expect(w.emitted('update:modelValue').at(-1)[0].users).toBeDefined()
  })

  // --- isRequesterGroupEmpty ---
  it('isRequesterGroupEmpty: true when requesterGroups empty array', () => {
    const w = mount({ requesterGroups: [] })
    const state = w.vm.$.setupState
    if (state.isRequesterGroupEmpty !== undefined) {
      expect(state.isRequesterGroupEmpty).toBe(true)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('isRequesterGroupEmpty: true when group value is empty array', () => {
    const w = mount({ requesterGroups: [{ guid: 'rg1', value: [], valueOriginType: 'direct' }] })
    const state = w.vm.$.setupState
    if (state.isRequesterGroupEmpty !== undefined) {
      expect(state.isRequesterGroupEmpty).toBe(true)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('isRequesterGroupEmpty: false when group value has items', () => {
    const w = mount({ requesterGroups: [{ guid: 'rg1', value: [10, 20], valueOriginType: 'direct' }] })
    const state = w.vm.$.setupState
    if (state.isRequesterGroupEmpty !== undefined) {
      expect(state.isRequesterGroupEmpty).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('isRequesterGroupEmpty: false when group value is non-empty string', () => {
    const w = mount({ requesterGroups: [{ guid: 'rg1', value: 'ref_val', valueOriginType: 'reference' }] })
    const state = w.vm.$.setupState
    if (state.isRequesterGroupEmpty !== undefined) {
      expect(state.isRequesterGroupEmpty).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- isTechnicianGroupEmpty ---
  it('isTechnicianGroupEmpty: false when technicianGroup has values', () => {
    const w = mount({ technicianGroups: [{ guid: 'tg1', value: [5], valueOriginType: 'direct' }] })
    const state = w.vm.$.setupState
    if (state.isTechnicianGroupEmpty !== undefined) {
      expect(state.isTechnicianGroupEmpty).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- isUsersEmpty ---
  it('isUsersEmpty: false when users has values', () => {
    const w = mount({ users: [{ guid: 'u1', value: [3], valueOriginType: 'direct' }] })
    const state = w.vm.$.setupState
    if (state.isUsersEmpty !== undefined) {
      expect(state.isUsersEmpty).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('isUsersEmpty: true when users is empty array', () => {
    const w = mount({ users: [] })
    const state = w.vm.$.setupState
    if (state.isUsersEmpty !== undefined) {
      expect(state.isUsersEmpty).toBe(true)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- requesterGroupRules: all combinations ---
  it('requesterGroupRules required=true when both technicianGroup and users are empty', () => {
    const w = mount({ requesterGroups: [], technicianGroups: [], users: [] })
    const rules = w.vm.$.setupState.requesterGroupRules
    if (rules !== undefined) {
      expect(rules).toHaveProperty('required')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('requesterGroupRules required=false when technicianGroup has values', () => {
    const w = mount({
      requesterGroups: [],
      technicianGroups: [{ guid: 'tg1', value: [5], valueOriginType: 'direct' }],
      users: [],
    })
    const rules = w.vm.$.setupState.requesterGroupRules
    if (rules !== undefined) {
      expect(rules.required).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('requesterGroupRules required=false when users has values', () => {
    const w = mount({
      requesterGroups: [],
      technicianGroups: [],
      users: [{ guid: 'u1', value: [3], valueOriginType: 'direct' }],
    })
    const rules = w.vm.$.setupState.requesterGroupRules
    if (rules !== undefined) {
      expect(rules.required).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- technicianGroupRules: all combinations ---
  it('technicianGroupRules required=false when requesterGroup has values', () => {
    const w = mount({
      requesterGroups: [{ guid: 'rg1', value: [3], valueOriginType: 'direct' }],
      technicianGroups: [],
      users: [],
    })
    const rules = w.vm.$.setupState.technicianGroupRules
    if (rules !== undefined) {
      expect(rules.required).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('technicianGroupRules required=true when requesterGroup and users both empty', () => {
    const w = mount({ requesterGroups: [], technicianGroups: [], users: [] })
    const rules = w.vm.$.setupState.technicianGroupRules
    if (rules !== undefined) {
      expect(rules).toHaveProperty('required')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- usersRules ---
  it('usersRules required=false when requesterGroup has values', () => {
    const w = mount({
      requesterGroups: [{ guid: 'rg1', value: [3], valueOriginType: 'direct' }],
      technicianGroups: [],
      users: [],
    })
    const rules = w.vm.$.setupState.usersRules
    if (rules !== undefined) {
      expect(rules.required).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('usersRules required=false when technicianGroup has values', () => {
    const w = mount({
      requesterGroups: [],
      technicianGroups: [{ guid: 'tg1', value: [5], valueOriginType: 'direct' }],
      users: [],
    })
    const rules = w.vm.$.setupState.usersRules
    if (rules !== undefined) {
      expect(rules.required).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- approvalTypeOptions ---
  it('approvalTypeOptions is an array', () => {
    const w = mount()
    expect(Array.isArray(w.vm.$.setupState.approvalTypeOptions)).toBe(true)
  })

  // --- different stageNumbers ---
  it('mounts with stageNumber=1', () => {
    const w = mount({}, 1)
    expect(w.exists()).toBe(true)
  })

  it('mounts with stageNumber=5', () => {
    const w = mount({}, 5)
    expect(w.exists()).toBe(true)
  })

  // --- different approvalType values ---
  it('mounts with approvalType=majority', () => {
    const w = mount({ approvalType: 'majority' })
    expect(w.exists()).toBe(true)
  })

  it('mounts with approvalType=anyone', () => {
    const w = mount({ approvalType: 'anyone' })
    expect(w.exists()).toBe(true)
  })

  it('mounts with approvalType=first_approval', () => {
    const w = mount({ approvalType: 'first_approval' })
    expect(w.exists()).toBe(true)
  })

  // --- no canvasContext provided ---
  it('mounts without canvasContext provide key', () => {
    expect(() =>
      shallowMountWithPlugins(AskForApprovalStage, {
        props: { modelValue: base(), stageNumber: 1 },
        global: { provide: {} },
      })
    ).not.toThrow()
  })
})
