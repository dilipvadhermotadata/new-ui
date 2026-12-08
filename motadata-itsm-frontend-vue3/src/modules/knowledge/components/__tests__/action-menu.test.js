import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const allowedModulesRef = ref([])
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: allowedModulesRef }),
}))

vi.mock('@components/approval/approval-action.vue', () => ({
  default: {
    name: 'ApprovalAction',
    props: ['show', 'moduleName', 'parentId', 'resourceName'],
    template: '<div class="approval-action-stub" />',
  },
}))
vi.mock('@/constants', () => ({
  default: { KNOWLEDGE: 'knowledge' },
}))

import ActionMenu from '../action-menu.vue'

const baseProps = {
  kb: { id: 1, name: 'KB-1', canEdit: true, status: 'draft', approvalStatus: 'pending' },
  moduleName: 'knowledge',
}

beforeEach(() => {
  allowedModulesRef.value = []
})

describe('ActionMenu', () => {
  it('renders the dropdown trigger', () => {
    const wrapper = mount(ActionMenu, { props: baseProps })
    expect(wrapper.find('.stub-MDropdown').exists()).toBe(true)
  })

  it('hasCreateApprovalPermission is false when knowledge.create.approval is missing from allowed modules', () => {
    allowedModulesRef.value = []
    const wrapper = mount(ActionMenu, { props: baseProps })
    expect(wrapper.vm.hasCreateApprovalPermission).toBe(false)
  })

  it('hasCreateApprovalPermission is true when knowledge.create.approval is in allowed modules', () => {
    allowedModulesRef.value = ['knowledge.create.approval']
    const wrapper = mount(ActionMenu, { props: baseProps })
    expect(wrapper.vm.hasCreateApprovalPermission).toBe(true)
  })

  // Relations and Audit Trail are first-class tabs on the detail page now, and
  // View Approvals was dropped, so the menu owns one drawer: Ask for Approval.
  it('initializes the approval drawer flag to false', () => {
    const wrapper = mount(ActionMenu, { props: baseProps })
    expect(wrapper.vm.showApprovalDrawer).toBe(false)
  })

  it('hide() invokes the dropdown ref hide() when present', () => {
    const wrapper = mount(ActionMenu, { props: baseProps })
    const dropdownHide = vi.fn()
    wrapper.vm.dropdownMenu = { hide: dropdownHide }
    wrapper.vm.hide()
    expect(dropdownHide).toHaveBeenCalled()
  })

  it('hide() is a no-op when dropdown ref is null', () => {
    const wrapper = mount(ActionMenu, { props: baseProps })
    wrapper.vm.dropdownMenu = null
    expect(() => wrapper.vm.hide()).not.toThrow()
  })

  it('renders the create-approval drawer and no others', () => {
    const wrapper = mount(ActionMenu, { props: baseProps })
    expect(wrapper.find('.approval-action-stub').exists()).toBe(true)
    expect(wrapper.find('.approval-details-stub').exists()).toBe(false)
    expect(wrapper.find('.relation-stub').exists()).toBe(false)
    expect(wrapper.find('.audit-stub').exists()).toBe(false)
  })

  // Print and Delete moved in from the header cluster; the menu only raises the
  // event — the orchestrator owns printKb()/deleteKb().
  it('declares print and delete as events', () => {
    expect(ActionMenu.emits).toEqual(
      expect.arrayContaining(['print', 'delete', 'approval-changed'])
    )
  })
})
