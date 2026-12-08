import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Lives outside components.test.js because that file pins the auth user to a
// superAdmin at module scope, which short-circuits every delegation-permission
// branch in this component.

const authUser = vi.hoisted(() => ({ value: {} }))
const technicians = vi.hoisted(() => ({ value: [] }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: authUser }),
}))

vi.mock('@state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: technicians }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request', 'change'] } }),
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request', CHANGE: 'change' },
}))

vi.mock('@utils/id', () => ({ generateId: () => 'guid-1' }))

vi.mock('@components/data-picker/leave-type-picker.vue', () => ({
  default: { name: 'LeaveTypePicker', props: ['modelValue'], template: '<div />' },
}))

import MarkLeaveForm from '../components/mark-leave-form.vue'

const ME = 7
const MY_REPORT = 8
const STRANGER = 9

// Every permission flag off unless a test turns it on.
const asUser = (overrides = {}) => ({
  id: ME,
  superAdminRole: false,
  allowDelegateApproval: false,
  allowDelegateApprovalTeam: false,
  allowWorkDelegationForSelf: false,
  allowWorkDelegationForTeam: false,
  ...overrides,
})

const setup = (user, formData = {}) => {
  authUser.value = asUser(user)
  const wrapper = shallowMount(MarkLeaveForm, {
    props: {
      formData: { technicianId: ME, startDate: 1000, endDate: 2000, ...formData },
      resetForm: vi.fn(),
      technicianIsDisabled: false,
    },
    global: {
      stubs: {
        FlotoTechnicianPicker: { name: 'FlotoTechnicianPicker', template: '<div />' },
        FlotoTechnicianGroupPicker: { name: 'FlotoTechnicianGroupPicker', template: '<div />' },
      },
    },
  })
  return wrapper.vm.$.setupState
}

beforeEach(() => {
  setActivePinia(createPinia())
  technicians.value = [
    { id: ME, managerId: 0 },
    { id: MY_REPORT, managerId: ME },
    { id: STRANGER, managerId: 99 },
  ]
})

describe('MarkLeaveForm — getTechnicianOptionIds', () => {
  it('offers every technician to a super admin', () => {
    expect(setup({ superAdminRole: true }).getTechnicianOptionIds).toEqual([
      ME,
      MY_REPORT,
      STRANGER,
    ])
  })

  it('offers only the logged-in user when they may delegate for self only', () => {
    expect(setup({ allowDelegateApproval: true }).getTechnicianOptionIds).toEqual([ME])
  })

  it('offers only direct reports when they may delegate for team only', () => {
    expect(setup({ allowDelegateApprovalTeam: true }).getTechnicianOptionIds).toEqual([MY_REPORT])
  })

  it('offers a sentinel id when a team-only manager has no reports', () => {
    technicians.value = [
      { id: ME, managerId: 0 },
      { id: STRANGER, managerId: 99 },
    ]
    // [0] matches nothing, which is what keeps the picker empty rather than
    // unfiltered.
    expect(setup({ allowDelegateApprovalTeam: true }).getTechnicianOptionIds).toEqual([0])
  })

  it('offers reports plus self when both delegation permissions are held', () => {
    const ids = setup({
      allowDelegateApproval: true,
      allowDelegateApprovalTeam: true,
    }).getTechnicianOptionIds
    expect(ids).toEqual([MY_REPORT, ME])
  })

  it('offers nobody when neither delegation permission is held', () => {
    expect(setup({}).getTechnicianOptionIds).toEqual([])
  })

  it('tolerates null entries in the technician list', () => {
    technicians.value = [null, { id: MY_REPORT, managerId: ME }]
    expect(setup({ allowDelegateApprovalTeam: true }).getTechnicianOptionIds).toEqual([MY_REPORT])
  })
})

describe('MarkLeaveForm — getWorkDelegateToTechnicianIds', () => {
  it('excludes the technician whose leave is being marked', () => {
    const ids = setup(
      { superAdminRole: true },
      { technicianId: MY_REPORT }
    ).getWorkDelegateToTechnicianIds
    expect(ids).not.toContain(MY_REPORT)
    expect(ids).toEqual([ME, STRANGER])
  })

  it('returns everyone when no technician is selected yet', () => {
    expect(
      setup({ superAdminRole: true }, { technicianId: undefined }).getWorkDelegateToTechnicianIds
    ).toEqual([ME, MY_REPORT, STRANGER])
  })
})

describe('MarkLeaveForm — isAllowedEnableDelegation', () => {
  it('allows it on an existing leave that already has delegation on', () => {
    // Editing must not strip delegation from a record just because the editor
    // lacks the permission to have created it.
    expect(setup({}, { id: 5, enableDelegation: true }).isAllowedEnableDelegation).toBe(true)
  })

  it('does not allow it on an existing leave with delegation off', () => {
    expect(setup({}, { id: 5, enableDelegation: false }).isAllowedEnableDelegation).toBe(false)
  })

  it('allows it for a super admin', () => {
    expect(setup({ superAdminRole: true }).isAllowedEnableDelegation).toBe(true)
  })

  it('allows a self-only delegator to delegate their own leave', () => {
    const user = { allowDelegateApproval: true, allowWorkDelegationForSelf: true }
    expect(setup(user, { technicianId: ME }).isAllowedEnableDelegation).toBe(true)
  })

  it('blocks a self-only delegator from delegating someone else leave', () => {
    const user = { allowDelegateApproval: true, allowWorkDelegationForSelf: true }
    expect(setup(user, { technicianId: MY_REPORT }).isAllowedEnableDelegation).toBe(false)
  })

  it('allows a team-only delegator to delegate for a direct report', () => {
    const user = { allowDelegateApprovalTeam: true, allowWorkDelegationForTeam: true }
    expect(setup(user, { technicianId: MY_REPORT }).isAllowedEnableDelegation).toBe(true)
  })

  it('blocks a team-only delegator from delegating for someone else report', () => {
    const user = { allowDelegateApprovalTeam: true, allowWorkDelegationForTeam: true }
    expect(setup(user, { technicianId: STRANGER }).isAllowedEnableDelegation).toBe(false)
  })

  const fullDelegator = {
    allowDelegateApproval: true,
    allowWorkDelegationForSelf: true,
    allowDelegateApprovalTeam: true,
    allowWorkDelegationForTeam: true,
  }

  it('allows a full delegator to delegate their own leave', () => {
    expect(setup(fullDelegator, { technicianId: ME }).isAllowedEnableDelegation).toBe(true)
  })

  it('allows a full delegator to delegate for a direct report', () => {
    expect(setup(fullDelegator, { technicianId: MY_REPORT }).isAllowedEnableDelegation).toBe(true)
  })

  it('blocks a full delegator for a technician outside their team', () => {
    expect(setup(fullDelegator, { technicianId: STRANGER }).isAllowedEnableDelegation).toBe(false)
  })

  it('blocks a user with no delegation permissions', () => {
    expect(setup({}).isAllowedEnableDelegation).toBe(false)
  })

  it('blocks a user who may approve but not delegate work', () => {
    expect(setup({ allowDelegateApproval: true }).isAllowedEnableDelegation).toBe(false)
  })
})

describe('MarkLeaveForm — isLeaveDelegationActionDisabled', () => {
  it('never disables the action for a super admin', () => {
    expect(
      setup({ superAdminRole: true }, { technicianId: STRANGER }).isLeaveDelegationActionDisabled
    ).toBe(false)
  })

  it('enables the action for a self-only delegator on their own leave', () => {
    const user = { allowDelegateApproval: true, allowWorkDelegationForSelf: true }
    expect(setup(user, { technicianId: ME }).isLeaveDelegationActionDisabled).toBe(false)
  })

  it('disables the action for a self-only delegator on another leave', () => {
    const user = { allowDelegateApproval: true, allowWorkDelegationForSelf: true }
    expect(setup(user, { technicianId: MY_REPORT }).isLeaveDelegationActionDisabled).toBe(true)
  })

  it('enables the action for a team-only delegator on a direct report', () => {
    const user = { allowDelegateApprovalTeam: true, allowWorkDelegationForTeam: true }
    expect(setup(user, { technicianId: MY_REPORT }).isLeaveDelegationActionDisabled).toBe(false)
  })

  it('disables the action for a team-only delegator outside their team', () => {
    const user = { allowDelegateApprovalTeam: true, allowWorkDelegationForTeam: true }
    expect(setup(user, { technicianId: STRANGER }).isLeaveDelegationActionDisabled).toBe(true)
  })

  it('disables the action when the user may delegate work for nobody', () => {
    expect(setup({ allowDelegateApproval: true }).isLeaveDelegationActionDisabled).toBe(true)
  })

  it('leaves the action enabled for a full delegator', () => {
    const user = {
      allowDelegateApproval: true,
      allowWorkDelegationForSelf: true,
      allowDelegateApprovalTeam: true,
      allowWorkDelegationForTeam: true,
    }
    expect(setup(user, { technicianId: ME }).isLeaveDelegationActionDisabled).toBe(false)
  })
})

describe('MarkLeaveForm — moduleOptions', () => {
  it('lists only the modules present in the license', () => {
    expect(setup({ superAdminRole: true }).moduleOptions.map((m) => m.key)).toEqual([
      'request',
      'change',
    ])
  })
})
