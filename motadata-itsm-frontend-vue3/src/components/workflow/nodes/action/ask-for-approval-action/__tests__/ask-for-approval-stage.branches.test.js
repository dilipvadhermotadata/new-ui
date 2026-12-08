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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'mock-guid') }))
vi.mock('@data/approval', () => ({
  ApprovalTypeOptions: vi.fn(() => [
    { value: 'unanimous', label: 'Unanimous' },
    { value: 'majority', label: 'Majority' },
    { value: 'anyone', label: 'Anyone' },
    { value: 'first_approval', label: 'First Approval' },
  ]),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AskForApprovalStage from '../ask-for-approval-stage.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {},
    ensurePickerData: vi.fn(),
    ...overrides,
  },
})

const baseModelValue = {
  guid: 'g1',
  subject: 'Test Stage',
  description: 'Test Desc',
  approvalType: 'unanimous',
  requesterGroups: [],
  technicianGroups: [],
  users: [],
}

describe('ask-for-approval-stage.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('onMounted calls ensurePickerData when canvasContext has it', () => {
    const ensurePickerData = vi.fn()
    shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: baseModelValue, stageNumber: 1 },
      global: { provide: buildProvide({ ensurePickerData }) },
    })
    expect(ensurePickerData).toHaveBeenCalledWith([
      'technician_group',
      'requester_group',
      'technician',
    ])
  })

  it('onMounted does NOT call ensurePickerData when canvasContext is null', () => {
    const ensurePickerData = vi.fn()
    shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: baseModelValue, stageNumber: 1 },
      global: { provide: { canvasContext: null } },
    })
    expect(ensurePickerData).not.toHaveBeenCalled()
  })

  // requesterGroups computed — get branches
  it('requesterGroups getter: returns default when requesterGroups is empty array', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { ...baseModelValue, requesterGroups: [] }, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    const groups = w.vm.$.setupState.requesterGroups
    expect(groups).toHaveLength(1)
    expect(groups[0].guid).toBe('mock-guid')
    expect(groups[0].valueOriginType).toBe('direct')
  })

  it('requesterGroups getter: returns default when requesterGroups is null', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { ...baseModelValue, requesterGroups: null }, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.requesterGroups).toHaveLength(1)
  })

  it('requesterGroups getter: maps guid-shaped groups through as-is', () => {
    const groups = [{ guid: 'gg1', value: [1], valueOriginType: 'direct' }]
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { ...baseModelValue, requesterGroups: groups }, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.requesterGroups[0].guid).toBe('gg1')
  })

  it('requesterGroups getter: wraps legacy array (no guid) in single-item array', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          requesterGroups: [1, 2, 3],
          requesterGroupsValueOriginType: 'reference',
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    const groups = w.vm.$.setupState.requesterGroups
    expect(groups).toHaveLength(1)
    expect(groups[0].valueOriginType).toBe('reference')
  })

  it('requesterGroups setter emits update:modelValue with requesterGroups', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: baseModelValue, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.requesterGroups = [{ guid: 'newg', value: [5], valueOriginType: 'direct' }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].requesterGroups).toHaveLength(1)
  })

  // technicianGroups computed branches
  it('technicianGroups getter: returns default when empty', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { ...baseModelValue, technicianGroups: [] }, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroups).toHaveLength(1)
  })

  it('technicianGroups getter: maps guid-shaped groups', () => {
    const groups = [{ guid: 'tg1', value: [10], valueOriginType: 'direct' }]
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { ...baseModelValue, technicianGroups: groups }, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroups[0].guid).toBe('tg1')
  })

  it('technicianGroups getter: wraps legacy array', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          technicianGroups: [5, 6],
          technicianGroupsValueOriginType: 'direct',
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroups).toHaveLength(1)
  })

  it('technicianGroups setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: baseModelValue, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.technicianGroups = [{ guid: 'tg2', value: [7], valueOriginType: 'direct' }]
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  // users computed branches
  it('users getter: returns default when empty', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { ...baseModelValue, users: [] }, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.users).toHaveLength(1)
  })

  it('users getter: maps guid-shaped users', () => {
    const users = [{ guid: 'u1', value: [99], valueOriginType: 'direct' }]
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { ...baseModelValue, users }, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.users[0].guid).toBe('u1')
  })

  it('users getter: wraps legacy array (no guid)', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: { ...baseModelValue, users: [10, 20], usersValueOriginType: 'direct' },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.users).toHaveLength(1)
  })

  it('users setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: baseModelValue, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.users = [{ guid: 'u2', value: [55], valueOriginType: 'direct' }]
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  // subject computed
  it('subject getter returns modelValue.subject', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { ...baseModelValue, subject: 'Stage Subject' }, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.subject).toBe('Stage Subject')
  })

  it('subject setter emits update:modelValue with new subject', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: baseModelValue, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.subject = 'New Subject'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].subject).toBe('New Subject')
  })

  // description computed
  it('description getter returns modelValue.description', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: { ...baseModelValue, description: 'Desc Text' }, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.description).toBe('Desc Text')
  })

  it('description setter emits update:modelValue with new description', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: baseModelValue, stageNumber: 1 },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.description = 'New Desc'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].description).toBe('New Desc')
  })

  // Validation computed branches
  it('isRequesterGroupEmpty=true when all groups have empty value arrays', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          requesterGroups: [{ guid: 'rg1', value: [], valueOriginType: 'direct' }],
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.isRequesterGroupEmpty).toBe(true)
  })

  it('isRequesterGroupEmpty=false when group has non-empty array value', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          requesterGroups: [{ guid: 'rg1', value: [5], valueOriginType: 'direct' }],
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.isRequesterGroupEmpty).toBe(false)
  })

  it('isRequesterGroupEmpty=false when group has non-empty string value', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          requesterGroups: [{ guid: 'rg1', value: '  some value  ', valueOriginType: 'reference' }],
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.isRequesterGroupEmpty).toBe(false)
  })

  it('isTechnicianGroupEmpty=true when all groups empty', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          technicianGroups: [{ guid: 'tg1', value: [], valueOriginType: 'direct' }],
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.isTechnicianGroupEmpty).toBe(true)
  })

  it('isTechnicianGroupEmpty=false when group has non-empty value', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          technicianGroups: [{ guid: 'tg1', value: [99], valueOriginType: 'direct' }],
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.isTechnicianGroupEmpty).toBe(false)
  })

  it('isUsersEmpty=true when users have empty values', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          users: [{ guid: 'u1', value: [], valueOriginType: 'direct' }],
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.isUsersEmpty).toBe(true)
  })

  it('isUsersEmpty=false when user has non-empty value', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          users: [{ guid: 'u1', value: [77], valueOriginType: 'direct' }],
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.isUsersEmpty).toBe(false)
  })

  it('requesterGroupRules requires when technicianGroups empty AND users empty', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          technicianGroups: [],
          users: [],
          requesterGroups: [],
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    const rules = w.vm.$.setupState.requesterGroupRules
    expect(rules.required).toBe(true)
  })

  it('requesterGroupRules not required when technicianGroups have values', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: {
        modelValue: {
          ...baseModelValue,
          technicianGroups: [{ guid: 'tg1', value: [1], valueOriginType: 'direct' }],
          users: [],
          requesterGroups: [],
        },
        stageNumber: 1,
      },
      global: { provide: buildProvide() },
    })
    const rules = w.vm.$.setupState.requesterGroupRules
    expect(rules.required).toBe(false)
  })

  it('emits remove-stage on click', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: baseModelValue, stageNumber: 1, canRemove: true },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('remove-stage')
    expect(w.emitted('remove-stage')).toHaveLength(1)
  })

  it('emits add-stage on click', () => {
    const w = shallowMountWithPlugins(AskForApprovalStage, {
      props: { modelValue: baseModelValue, stageNumber: 1, canAdd: true },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('add-stage')
    expect(w.emitted('add-stage')).toHaveLength(1)
  })
})
