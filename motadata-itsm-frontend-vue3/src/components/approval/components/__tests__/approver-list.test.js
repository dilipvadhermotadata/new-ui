import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../../approval-api', () => ({
  getApproversApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updateApproverApi: vi.fn().mockResolvedValue({}),
  remindApproverApi: vi.fn().mockResolvedValue({}),
  ignoreApproverApi: vi.fn().mockResolvedValue({}),
  deleteApproverApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('../approval-status-icon.vue', () => ({
  default: { name: 'StatusIcon', template: '<div />', props: ['status'] },
}))
vi.mock('../approval-asset-update-drawer.vue', () => ({
  default: {
    name: 'ApprovalAssetUpdateDrawer',
    template: '<div />',
    props: ['stageId', 'open'],
    emits: ['update:open'],
  },
}))
vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({})),
  colors: {
    success: '#89c540',
    primary: '#099dd9',
    error: '#f04e3e',
    warning: '#f5bc18',
  },
}))
vi.mock('@/state/technician', () => ({
  useTechnicianComputed: () => ({}),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: [] },
    theme: { value: 'default' },
  }),
}))
const { mockUser, mockIsPortalLogin } = vi.hoisted(() => ({
  mockUser: { value: {} },
  // Ref-shaped so the component template auto-unwraps it like a real ref.
  mockIsPortalLogin: { __v_isRef: true, value: false },
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: mockIsPortalLogin, user: mockUser }),
}))
vi.mock('@/modules/my-approval/components/approval-decision-action.vue', () => ({
  default: {
    name: 'ApprovalDecisionAction',
    template: '<div class="approval-decision-action-stub" />',
    // Boolean like the real prop, so the bare `refer-back-in-menu` attribute casts to true.
    props: {
      status: String,
      approvalSettings: Object,
      approver: Object,
      referBackInMenu: Boolean,
    },
    emits: ['refresh'],
  },
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    PURCHASE: 'purchase',
    KNOWLEDGE: 'knowledge',
  },
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => `${d}`) }))

import ApproverList from '../approver-list.vue'

describe('ApproverList', () => {
  const defaultProps = {
    stage: { id: 1, approvalId: 10 },
    disabled: false,
    moduleName: 'request',
  }

  beforeEach(() => {
    // Reset the shared auth mock so state can't leak between tests.
    mockUser.value = {}
    mockIsPortalLogin.value = false
  })

  it('renders without errors', () => {
    const wrapper = mount(ApproverList, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults hideAction to false', () => {
    const wrapper = mount(ApproverList, { props: defaultProps })
    expect(wrapper.props('hideAction')).toBe(false)
  })

  it('computes columns with action columns when not disabled', () => {
    const wrapper = mount(ApproverList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.columns.length).toBeGreaterThan(1)
    expect(state.columns.find((c) => c.key === 'action')).toBeDefined()
  })

  it('computes columns without action columns when disabled', () => {
    const wrapper = mount(ApproverList, {
      props: { ...defaultProps, disabled: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.columns.length).toBe(1)
    expect(state.columns[0].key).toBe('name')
  })

  it('hasIgnorePermission is true for non-approval modules', () => {
    const wrapper = mount(ApproverList, {
      props: { ...defaultProps, moduleName: 'other' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.hasIgnorePermission).toBe(true)
  })

  it('hasDeletePermission is true for non-approval modules', () => {
    const wrapper = mount(ApproverList, {
      props: { ...defaultProps, moduleName: 'other' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.hasDeletePermission).toBe(true)
  })

  it('approvalSettings prop defaults to an empty object', () => {
    const wrapper = mount(ApproverList, { props: defaultProps })
    expect(wrapper.props('approvalSettings')).toEqual({})
  })

  describe('canTakeApprovalAction', () => {
    it('returns true when the logged-in user is the pending approver on the row', () => {
      mockUser.value = { id: 100 }
      const wrapper = mount(ApproverList, { props: defaultProps })
      const { canTakeApprovalAction } = wrapper.vm.$.setupState
      expect(canTakeApprovalAction({ status: 'pending', userId: 100 })).toBe(true)
    })

    it('returns false when the row is not pending', () => {
      mockUser.value = { id: 100 }
      const wrapper = mount(ApproverList, { props: defaultProps })
      const { canTakeApprovalAction } = wrapper.vm.$.setupState
      expect(canTakeApprovalAction({ status: 'approved', userId: 100 })).toBe(false)
    })

    it('returns false when the row approver is a different user', () => {
      mockUser.value = { id: 100 }
      const wrapper = mount(ApproverList, { props: defaultProps })
      const { canTakeApprovalAction } = wrapper.vm.$.setupState
      expect(canTakeApprovalAction({ status: 'pending', userId: 999 })).toBe(false)
    })

    it('returns false on a disabled (future/inactive) stage', () => {
      mockUser.value = { id: 100 }
      const wrapper = mount(ApproverList, { props: { ...defaultProps, disabled: true } })
      const { canTakeApprovalAction } = wrapper.vm.$.setupState
      expect(canTakeApprovalAction({ status: 'pending', userId: 100 })).toBe(false)
    })

    it('returns false when hideAction is set (disabled / archived container)', () => {
      mockUser.value = { id: 100 }
      const wrapper = mount(ApproverList, { props: { ...defaultProps, hideAction: true } })
      const { canTakeApprovalAction } = wrapper.vm.$.setupState
      expect(canTakeApprovalAction({ status: 'pending', userId: 100 })).toBe(false)
    })

    it('returns true when the user is a delegate for the row approver', () => {
      mockUser.value = { id: 100, delegatorApproval: [777] }
      const wrapper = mount(ApproverList, { props: defaultProps })
      const { canTakeApprovalAction } = wrapper.vm.$.setupState
      expect(canTakeApprovalAction({ status: 'pending', userId: 777 })).toBe(true)
    })
  })

  it('handleDecisionActionTaken emits approver-action-taken and refreshes the list', () => {
    const wrapper = mount(ApproverList, { props: defaultProps })
    const refreshSpy = vi.fn()
    wrapper.vm.$.setupState.list = { refresh: refreshSpy }
    wrapper.vm.$.setupState.handleDecisionActionTaken()
    expect(wrapper.emitted('approver-action-taken')).toBeTruthy()
    expect(refreshSpy).toHaveBeenCalled()
  })

  // TFS-40392 — the Action column behaves differently for a technician vs a
  // Requester in the Support Portal. FlotoCrudContainer is globally stubbed
  // without slots, so this local stub renders the `action` scoped slot to
  // exercise the Action <td>.
  describe('Action column — portal vs technician', () => {
    const withActionRow = (item, extraProps = {}, provide = {}) =>
      mount(ApproverList, {
        props: { ...defaultProps, ...extraProps },
        global: {
          provide,
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              props: ['columns', 'fetchFn', 'updateFn'],
              template:
                '<div class="crud-stub"><slot name="action" :item="rowItem" :items="rowItems" /></div>',
              data: () => ({ rowItem: item, rowItems: [item] }),
            },
          },
        },
      })

    it('shows the 3-dot management menu for a technician on a pending approver', () => {
      mockIsPortalLogin.value = false
      mockUser.value = { id: 1 }
      const wrapper = withActionRow({ id: 5, status: 'pending', userId: 999 })
      expect(wrapper.find('.stub-MDropdown').exists()).toBe(true)
    })

    it('hides the 3-dot management menu for a portal Requester', () => {
      mockIsPortalLogin.value = true
      mockUser.value = { id: 1 }
      const wrapper = withActionRow({ id: 5, status: 'pending', userId: 999 })
      // Remind / Ignore / Delete are technician-only management actions —
      // they must stay hidden in the Support Portal.
      expect(wrapper.find('.stub-MDropdown').exists()).toBe(false)
    })

    // The global MDropdown stub drops the #menu slot; render it to assert on the items.
    const withMenu = (item, extraProps = {}) =>
      mount(ApproverList, {
        props: { ...defaultProps, ...extraProps },
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              props: ['columns', 'fetchFn', 'updateFn'],
              template:
                '<div class="crud-stub"><slot name="action" :item="rowItem" :items="rowItems" /></div>',
              data: () => ({ rowItem: item, rowItems: [item] }),
            },
            MDropdown: {
              template:
                '<div class="stub-MDropdown"><slot name="trigger" /><slot name="menu" /></div>',
            },
            MMenu: { template: '<div><slot /></div>' },
            MMenuItem: { template: '<div class="menu-item"><slot /></div>' },
          },
        },
      })

    it('shows Approve / Reject decisions and only Refer Back in the menu to a portal Requester who is the approver', () => {
      mockIsPortalLogin.value = true
      mockUser.value = { id: 100 }
      const wrapper = withMenu({ id: 5, status: 'pending', userId: 100 })
      // The bug: a Requester in the Support Portal saw an empty Action cell.
      expect(wrapper.find('.approval-decision-action-stub').exists()).toBe(true)
      // The menu opens for Refer Back only; management actions stay technician-only.
      const items = wrapper.findAll('.menu-item').map((i) => i.text())
      expect(items).toEqual(['refer_back'])
    })

    it('offers Refer Back alongside the management actions to a technician approver', () => {
      mockIsPortalLogin.value = false
      mockUser.value = { id: 100 }
      const wrapper = withMenu({ id: 5, status: 'pending', userId: 100 })
      const text = wrapper.find('.stub-MDropdown').text()
      expect(text).toContain('refer_back')
      expect(text).toContain('remind')
    })

    it('always tells the decision action that Refer Back lives in the row menu', () => {
      mockUser.value = { id: 100 }
      const wrapper = withActionRow({ id: 5, status: 'pending', userId: 100 })
      const action = wrapper.findComponent({ name: 'ApprovalDecisionAction' })
      expect(action.exists()).toBe(true)
      expect(action.props('referBackInMenu')).toBe(true)
    })

    it('renders no actions for a portal Requester who is not the approver', () => {
      mockIsPortalLogin.value = true
      mockUser.value = { id: 100 }
      const wrapper = withActionRow({ id: 5, status: 'pending', userId: 777 })
      expect(wrapper.find('.approval-decision-action-stub').exists()).toBe(false)
      expect(wrapper.find('.stub-MDropdown').exists()).toBe(false)
    })
  })

  it('getApprovers calls getApproversApi', async () => {
    const { getApproversApi } = await import('../../approval-api')
    const wrapper = mount(ApproverList, { props: defaultProps })
    wrapper.vm.$.setupState.getApprovers(10, 0)
    expect(getApproversApi).toHaveBeenCalledWith(1, 10, 0, {})
  })

  it('getApprovers passes archived flag for CHANGE module', async () => {
    const { getApproversApi } = await import('../../approval-api')
    const wrapper = mount(ApproverList, {
      props: { ...defaultProps, moduleName: 'change' },
    })
    wrapper.vm.$.setupState.getApprovers(10, 0)
    expect(getApproversApi).toHaveBeenLastCalledWith(1, 10, 0, { archived: true })
  })

  it('updateApprover calls updateApproverApi and emits approver-action-taken', async () => {
    const { updateApproverApi } = await import('../../approval-api')
    const wrapper = mount(ApproverList, { props: defaultProps })
    await wrapper.vm.$.setupState.updateApprover({ id: 5 })
    expect(updateApproverApi).toHaveBeenCalledWith({ id: 5 })
    expect(wrapper.emitted('approver-action-taken')).toBeTruthy()
  })

  it('remindApproval calls remindApproverApi', async () => {
    const { remindApproverApi } = await import('../../approval-api')
    const wrapper = mount(ApproverList, { props: defaultProps })
    await wrapper.vm.$.setupState.remindApproval(7)
    expect(remindApproverApi).toHaveBeenCalledWith(7)
  })

  it('refresh calls list ref refresh when set', () => {
    const wrapper = mount(ApproverList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.list = { refresh: vi.fn() }
    state.refresh()
    expect(state.list.refresh).toHaveBeenCalled()
  })

  it('refresh is a no-op when list is null', () => {
    const wrapper = mount(ApproverList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.list = null
    expect(() => state.refresh()).not.toThrow()
  })

  it('ignoreApprover calls ignoreApproverApi and emits', async () => {
    const { ignoreApproverApi } = await import('../../approval-api')
    const wrapper = mount(ApproverList, { props: defaultProps })
    wrapper.vm.$.setupState.list = { refresh: vi.fn() }
    await wrapper.vm.$.setupState.ignoreApprover(9)
    expect(ignoreApproverApi).toHaveBeenCalledWith(9)
    expect(wrapper.emitted('approver-action-taken')).toBeTruthy()
  })

  it('deleteApprover with single item emits refresh-page', async () => {
    const { deleteApproverApi } = await import('../../approval-api')
    const wrapper = mount(ApproverList, { props: defaultProps })
    wrapper.vm.$.setupState.list = { refresh: vi.fn() }
    await wrapper.vm.$.setupState.deleteApprover(2, [{ id: 2 }])
    expect(deleteApproverApi).toHaveBeenCalledWith(2)
    expect(wrapper.emitted('refresh-page')).toBeTruthy()
  })

  it('deleteApprover with multiple items emits approver-action-taken', async () => {
    const wrapper = mount(ApproverList, { props: defaultProps })
    wrapper.vm.$.setupState.list = { refresh: vi.fn() }
    await wrapper.vm.$.setupState.deleteApprover(2, [{ id: 1 }, { id: 2 }])
    expect(wrapper.emitted('approver-action-taken')).toBeTruthy()
  })

  it('hasIgnorePermission false when module is request without permission', () => {
    const wrapper = mount(ApproverList, { props: defaultProps })
    expect(wrapper.vm.$.setupState.hasIgnorePermission).toBe(false)
  })

  it('hasDeletePermission false when module is request without permission', () => {
    const wrapper = mount(ApproverList, { props: defaultProps })
    expect(wrapper.vm.$.setupState.hasDeletePermission).toBe(false)
  })
})
