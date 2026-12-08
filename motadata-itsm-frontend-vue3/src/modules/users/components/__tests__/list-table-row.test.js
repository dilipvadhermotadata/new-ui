import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'admin.users.edit', params: {} })),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => val),
}))

import { shallowMount } from '@vue/test-utils'
import ListTableRow from '../list-table-row.vue'

const defaultItem = {
  id: 1,
  name: 'Test User',
  email: 'test@example.com',
  archived: false,
  anonymizeStatus: null,
  blocked: false,
  userType: 'technician',
  allowToLogin: true,
  doNotDisturb: false,
  vip: false,
  allowDelegateApproval: true,
  allowDelegateApprovalTeam: false,
  allowWorkDelegationForSelf: false,
  allowWorkDelegationForTeam: false,
}

describe('ListTableRow', () => {
  let wrapper

  const createWrapper = (props = {}, stubOverrides = {}) => {
    return shallowMount(ListTableRow, {
      props: {
        index: 0,
        selectable: true,
        columnWidths: [],
        moduleName: 'technician',
        item: defaultItem,
        selectedItemIds: [],
        activeItem: null,
        onRowClick: vi.fn(),
        toggleSelectItem: vi.fn(),
        update: vi.fn(),
        columns: [{ key: 'name', name: 'Name' }],
        ...props,
      },
      global: {
        stubs: {
          FlotoLink: { template: '<a><slot /></a>' },
          FlotoUserAvatar: { template: '<span />' },
          TechnicianAvailabilityStatus: { template: '<span />' },
          MCheckbox: { template: '<input type="checkbox" />' },
          FlotoDepartmentPicker: { template: '<div />' },
          FlotoTimeZonePicker: { template: '<div />' },
          FlotoTechnicianGroupPicker: { template: '<div />' },
          FlotoRequesterGroupPicker: { template: '<div />' },
          FlotoSupportLevelPicker: { template: '<div />' },
          SelectedItemPills: {
            name: 'SelectedItemPills',
            props: ['value', 'modelValue', 'usePopover', 'closable'],
            template: '<div />',
          },
          AccessScopePicker: { template: '<div />' },
          ListTableCustomFieldValue: { template: '<div />' },
          SsoConfigPicker: { template: '<div />' },
          ...stubOverrides,
        },
      },
    })
  }

  beforeEach(() => {
    wrapper = createWrapper()
  })

  it('renders a table row', () => {
    expect(wrapper.find('tr').exists()).toBe(true)
  })

  it('renders checkbox when selectable is true', () => {
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(true)
  })

  it('does not render checkbox when selectable is false', () => {
    wrapper = createWrapper({ selectable: false })
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false)
  })

  it('applies active-item class when item is selected', () => {
    wrapper = createWrapper({ selectedItemIds: [1] })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('does not apply active-item class when item is not selected', () => {
    wrapper = createWrapper({ selectedItemIds: [] })
    expect(wrapper.find('tr').classes()).not.toContain('active-item')
  })

  describe('computed locatinaName', () => {
    it('returns --- when item has no location', () => {
      wrapper = createWrapper({ item: { ...defaultItem, location: null } })
      expect(wrapper.vm.locatinaName).toBe('---')
    })

    it('returns location name when location found in list', () => {
      wrapper = createWrapper({
        item: { ...defaultItem, location: 5 },
        locationList: [{ id: 5, name: 'HQ' }],
      })
      expect(wrapper.vm.locatinaName).toBe('HQ')
    })

    it('returns --- when location not found in list', () => {
      wrapper = createWrapper({
        item: { ...defaultItem, location: 99 },
        locationList: [{ id: 1, name: 'HQ' }],
      })
      expect(wrapper.vm.locatinaName).toBe('---')
    })
  })

  describe('computed managerName', () => {
    it('returns --- when item has no managerId', () => {
      wrapper = createWrapper({ item: { ...defaultItem, managerId: null } })
      expect(wrapper.vm.managerName).toBe('---')
    })

    it('returns manager name when found in list', () => {
      wrapper = createWrapper({
        item: { ...defaultItem, managerId: 3 },
        managerList: [{ id: 3, name: 'Manager A' }],
      })
      expect(wrapper.vm.managerName).toBe('Manager A')
    })
  })

  describe('computed rolesNames', () => {
    it('returns role names for technician', () => {
      wrapper = createWrapper({
        item: { ...defaultItem, roles: [10, 20] },
        roleList: [
          { id: 10, name: 'Admin' },
          { id: 20, name: 'Agent' },
        ],
      })
      expect(wrapper.vm.rolesNames).toEqual(['Admin', 'Agent'])
    })

    it('returns requesterRoles for requester module', () => {
      wrapper = createWrapper({
        moduleName: 'requester',
        item: { ...defaultItem, userType: 'requester', requesterRoles: [5] },
        roleList: [{ id: 5, name: 'Requester Role' }],
      })
      expect(wrapper.vm.rolesNames).toEqual(['Requester Role'])
    })

    // Bug 41908 regression: SelectedItemPills declares `value` (not `modelValue`)
    // so the row must bind `:value=`. Passing `:model-value=` left the required
    // `value` prop undefined and the column rendered blank.
    it('passes resolved role names to SelectedItemPills via `value` prop (Bug 41908)', () => {
      wrapper = createWrapper({
        item: { ...defaultItem, roles: [10, 20] },
        roleList: [
          { id: 10, name: 'Admin' },
          { id: 20, name: 'Agent' },
        ],
        columns: [{ key: 'roles', name: 'Roles' }],
      })
      const pills = wrapper.findComponent({ name: 'SelectedItemPills' })
      expect(pills.exists()).toBe(true)
      expect(pills.props('value')).toEqual(['Admin', 'Agent'])
      // Must NOT use modelValue — the component has no such prop and the
      // binding would silently drop, leaving the column blank.
      expect(pills.props('modelValue')).toBeUndefined()
    })

    it('passes requester role names to SelectedItemPills via `value` prop (Bug 41908)', () => {
      wrapper = createWrapper({
        moduleName: 'requester',
        item: { ...defaultItem, userType: 'requester', requesterRoles: [5] },
        roleList: [{ id: 5, name: 'Requester Role' }],
        columns: [{ key: 'roles', name: 'Roles' }],
      })
      const pills = wrapper.findComponent({ name: 'SelectedItemPills' })
      expect(pills.exists()).toBe(true)
      expect(pills.props('value')).toEqual(['Requester Role'])
    })

    it('renders --- when no roles resolve (empty roleList)', () => {
      wrapper = createWrapper({
        item: { ...defaultItem, roles: [10, 20] },
        roleList: [],
        columns: [{ key: 'roles', name: 'Roles' }],
      })
      expect(wrapper.findComponent({ name: 'SelectedItemPills' }).exists()).toBe(false)
      expect(wrapper.text()).toContain('---')
    })
  })

  // The row hands its server-resolved group scopes to the read-only picker, which shows them
  // as "<scope> (Through group <group>)" without asking the server per row.
  describe('access scope column', () => {
    const AccessScopePickerStub = {
      name: 'AccessScopePicker',
      props: {
        modelValue: Array,
        groupAccessScopes: Array,
        options: Array,
        disabled: Boolean,
        multiple: Boolean,
      },
      template: '<div class="stub-AccessScopePicker" />',
    }
    const groupRows = [{ groupId: 10, scopes: [{ id: 2, name: 'Group Scope' }] }]
    const scopeColumn = (props) =>
      createWrapper(
        { columns: [{ key: 'accessScopes', name: 'Access Scope' }], ...props },
        { AccessScopePicker: AccessScopePickerStub }
      ).findComponent({ name: 'AccessScopePicker' })

    it("passes the technician's direct and group scopes to a read-only picker", () => {
      const picker = scopeColumn({
        item: { ...defaultItem, accessScopes: [1], groupAccessScopes: groupRows },
        customScopeOptions: [{ id: 1, name: 'Direct' }],
      })

      expect(picker.props('modelValue')).toEqual([1])
      expect(picker.props('groupAccessScopes')).toEqual(groupRows)
      expect(picker.props('options')).toEqual([{ id: 1, name: 'Direct' }])
      expect(picker.props('disabled')).toBe(true)
    })

    it('shows no scope picker for requesters', () => {
      expect(scopeColumn({ moduleName: 'requester' }).exists()).toBe(false)
    })
  })

  describe('computed companyName', () => {
    it('returns --- when companyId is empty array', () => {
      wrapper = createWrapper({ item: { ...defaultItem, companyId: [] } })
      expect(wrapper.vm.companyName).toBe('---')
    })

    it('returns company names joined by comma', () => {
      wrapper = createWrapper({
        item: { ...defaultItem, companyId: [1, 2] },
        companyList: [
          { id: 1, displayName: 'Acme' },
          { id: 2, displayName: 'Corp' },
        ],
      })
      expect(wrapper.vm.companyName).toBe('Acme, Corp')
    })
  })
})
