import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockBulkUpdateUserApi = vi.hoisted(() => vi.fn().mockResolvedValue({ failed: [] }))
const mockErrorToast = vi.hoisted(() => vi.fn())
const mockUserFields = vi.hoisted(() => vi.fn(() => []))
const mockHiddenFields = vi.hoisted(() => ({ current: [] }))
const mockMspState = vi.hoisted(() => ({ enableMsp: true }))
const mockLicenseState = vi.hoisted(() => ({
  hasProjectRequesterLicense: false,
}))

vi.mock('moment', () => {
  const fn = { toJDFString: vi.fn((v) => `jdf_${v}`) }
  const mockMoment = () => fn
  mockMoment.fn = fn
  mockMoment.prototype = fn
  return { default: mockMoment }
})
vi.mock('@motadata/ui', () => ({ errorToast: mockErrorToast }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: { USER: 'user', ASSET: 'asset', CMDB: 'cmdb' },
}))
vi.mock('@/state/form/helpers', async () => {
  const { computed } = await import('vue')
  return {
    useFormComputed: () => ({
      userHiddenFields: computed(() => mockHiddenFields.current),
      userFields: mockUserFields,
    }),
  }
})
vi.mock('@/state/msp-config/helpers', async () => {
  const { computed } = await import('vue')
  return {
    useMspConfigComputed: () => ({ enableMsp: computed(() => mockMspState.enableMsp) }),
  }
})
vi.mock('@/state/license/helpers', async () => {
  const { computed } = await import('vue')
  return {
    useLicenseComputed: () => ({
      hasProjectRequesterLicense: computed(() => mockLicenseState.hasProjectRequesterLicense),
    }),
  }
})
vi.mock('@/data/form', () => ({
  flattenFields: vi.fn((f) => f),
  bulkActionsSupportedFields: [
    'text',
    'textarea',
    'richtextarea',
    'dropdown',
    'multiSelectDropdown',
    'datetime',
    'number',
    'radio',
    'dependent',
  ],
}))
vi.mock('@components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', template: '<div />' },
}))
vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/manager-picker.vue', () => ({
  default: { name: 'ManagerPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/license-type-picker.vue', () => ({
  default: { name: 'LicensePicker', template: '<div />' },
}))
vi.mock('@components/date-format/format-selector.vue', () => ({
  default: { name: 'FormatSelector', template: '<div />' },
}))
vi.mock('@components/data-picker/access-scope-picker.vue', () => ({
  default: { name: 'AccessScopePicker', template: '<div />' },
}))
vi.mock('../../../users-api', () => ({
  bulkUpdateUserApi: mockBulkUpdateUserApi,
}))
vi.mock('@/modules/access-scope/access-scope-api', () => ({
  getAccessScopesApi: vi.fn().mockResolvedValue({ items: [] }),
  getGroupsAccessScopesApi: vi.fn().mockResolvedValue([]),
}))

import Update from '../update.vue'

// Mirrors the shape the User form definition returns for system fields. A field carries BOTH
// an inputType (`location`) and a paramName (`locationId`); getHiddenFields returns paramNames,
// so the two must stay distinct here or the hidden-field guard is not actually exercised.
const systemField = ([inputType, paramName]) => ({
  id: inputType,
  inputType,
  paramName,
  isSystemField: true,
  attributes: {},
})

const SUPPORTED_SYSTEM_FIELDS = [
  ['location', 'locationId'],
  ['department', 'departmentId'],
  ['manager', 'managerId'],
  ['contact_no', 'contactNo'],
  ['alt_contact_no_1', 'altContactNo1'],
  ['alt_contact_no_2', 'altContactNo2'],
  ['timezone', 'timezone'],
  ['company', 'companyIds'],
  ['user_group', 'groups'],
  ['roles', 'roles'],
  ['support_level', 'supportLevel'],
  ['user_license_type', 'licenseType'],
  ['access_scopes', 'accessScopes'],
  ['vip', 'vip'],
  ['date_format', 'dateFormat'],
  ['time_format', 'timeFormat'],
  ['date_time_format', 'dateTimeFormat'],
  ['allow_to_login', 'allowToLogin'],
  ['allow_delegate_approval', 'allowDelegateApproval'],
  ['allow_delegate_team_approval', 'allowDelegateApprovalTeam'],
  ['verified', 'verified'],
  ['do_not_disturb', 'doNotDisturb'],
  ['allow_delegate_work', 'allowWorkDelegationForSelf'],
  ['allow_delegate_team_work', 'allowWorkDelegationForTeam'],
  ['restrict_data_access_to_own_company', 'restrictedCompanyAccess'],
]

const ALL_SUPPORTED_SYSTEM_FIELDS = SUPPORTED_SYSTEM_FIELDS.map(systemField)

describe('users/action-menu-items/update.vue', () => {
  const mount = (props = {}) =>
    shallowMount(Update, {
      props: { type: 'technician', selectedIds: [1, 2], ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockBulkUpdateUserApi.mockResolvedValue({ failed: [] })
    mockUserFields.mockReturnValue(ALL_SUPPORTED_SYSTEM_FIELDS)
    mockHiddenFields.current = []
    mockMspState.enableMsp = true
    mockLicenseState.hasProjectRequesterLicense = false
  })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('accepts required props', () => {
    const wrapper = mount()
    expect(wrapper.props('type')).toBe('technician')
    expect(wrapper.props('selectedIds')).toEqual([1, 2])
  })

  it('keeps the drawer closed until open() is called', () => {
    const wrapper = mount()
    expect(wrapper.vm.showForm).toBe(false)
    wrapper.vm.open()
    expect(wrapper.vm.showForm).toBe(true)
  })

  it('open() clears any state left over from a previous run', () => {
    const wrapper = mount()
    wrapper.vm.toggleField(5, 'locationId')
    wrapper.vm.handleAppendChange('appendGroups', true)
    wrapper.vm.open()
    expect(wrapper.vm.formData).toEqual({})
    expect(wrapper.vm.appendFlags.appendGroups).toBe(false)
  })

  describe('dirty-field tracking', () => {
    it('starts with no fields marked for update', () => {
      const wrapper = mount()
      expect(wrapper.vm.formData).toEqual({})
      expect(wrapper.vm.buildUpdateMap()).toEqual({})
    })

    it('records a touched field', () => {
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      expect(wrapper.vm.formData.locationId).toBe(7)
      expect(wrapper.vm.buildUpdateMap()).toEqual({ locationId: 7 })
    })

    it('drops the key again when the field is cleared', () => {
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      wrapper.vm.toggleField(undefined, 'locationId')
      expect('locationId' in wrapper.vm.formData).toBe(false)
      expect(wrapper.vm.buildUpdateMap()).toEqual({})
    })

    it('retains boolean false as a real value', () => {
      const wrapper = mount()
      wrapper.vm.toggleField(false, 'allowToLogin')
      expect(wrapper.vm.formData.allowToLogin).toBe(false)
      expect('allowToLogin' in wrapper.vm.formData).toBe(true)
    })

    it('leaves an untouched switch out of the update map', () => {
      // A switch renders "off" before it is touched; that must not be read as a value.
      const wrapper = mount()
      expect(wrapper.vm.formData.allowToLogin).toBeUndefined()
      expect(wrapper.vm.buildUpdateMap()).toEqual({})
    })

    it('sends a switch turned on as true', () => {
      const wrapper = mount()
      wrapper.vm.toggleField(true, 'doNotDisturb')
      expect(wrapper.vm.buildUpdateMap()).toEqual({ doNotDisturb: true })
    })

    it('sends a switch turned on then off again as false, since it was touched', () => {
      const wrapper = mount()
      wrapper.vm.toggleField(true, 'allowToLogin')
      wrapper.vm.toggleField(false, 'allowToLogin')
      expect(wrapper.vm.buildUpdateMap()).toEqual({ allowToLogin: false })
    })

    it('marks a switch changed only once it has been touched', () => {
      const wrapper = mount()
      expect(wrapper.vm.isFieldChanged('allowToLogin')).toBe(false)
      wrapper.vm.toggleField(false, 'allowToLogin')
      expect(wrapper.vm.isFieldChanged('allowToLogin')).toBe(true)
    })

    it('returns a reset switch to "no change" and drops it from the update map', () => {
      // Reset calls toggleField(undefined, ...), the same path a cleared picker takes.
      const wrapper = mount()
      wrapper.vm.toggleField(true, 'doNotDisturb')
      wrapper.vm.toggleField(undefined, 'doNotDisturb')
      expect(wrapper.vm.isFieldChanged('doNotDisturb')).toBe(false)
      expect(wrapper.vm.buildUpdateMap()).toEqual({})
    })

    it('offers VIP as real boolean radio values, like the User form', () => {
      const wrapper = mount({ type: 'requester' })
      expect(wrapper.vm.vipOptions.map((o) => o.value)).toEqual([true, false])
    })

    it('sends a VIP "No" as boolean false', () => {
      const wrapper = mount({ type: 'requester' })
      wrapper.vm.toggleField(false, 'vip')
      expect(wrapper.vm.buildUpdateMap()).toEqual({ vip: false })
    })

    it('retains 0 as a real value', () => {
      const wrapper = mount()
      wrapper.vm.toggleField(0, 'managerId')
      expect(wrapper.vm.formData.managerId).toBe(0)
    })

    it('never sends an untouched field', () => {
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      const updateMap = wrapper.vm.buildUpdateMap()
      expect(updateMap).toEqual({ locationId: 7 })
      expect('departmentId' in updateMap).toBe(false)
      expect('roles' in updateMap).toBe(false)
    })
  })

  describe('type-specific server keys', () => {
    it('uses groups/roles for technicians', () => {
      const wrapper = mount({ type: 'technician' })
      expect(wrapper.vm.groupsParamName).toBe('groups')
      expect(wrapper.vm.rolesParamName).toBe('roles')
    })

    it('uses groups/requesterRoles for requesters', () => {
      const wrapper = mount({ type: 'requester' })
      expect(wrapper.vm.groupsParamName).toBe('groups')
      expect(wrapper.vm.rolesParamName).toBe('requesterRoles')
    })
  })

  describe('append checkbox placement', () => {
    // Stubs render their default slot so the drawer body and each MCol (div.stub-MCol) exist.
    const mountWithBody = (props = {}) =>
      shallowMount(Update, {
        props: { type: 'technician', selectedIds: [1, 2], ...props },
        global: { renderStubDefaultSlot: true },
      })
    const columnOf = (wrapper, selector) => wrapper.find(selector).element.closest('.stub-MCol')

    it('renders Append to Existing Groups in the same column as the Groups field', () => {
      const wrapper = mountWithBody()
      const column = columnOf(wrapper, '#append-groups-checkbox')
      expect(column).not.toBeNull()
      expect(column.querySelector('#group-picker')).not.toBeNull()
    })

    it('renders Append to Existing Roles in the same column as the Roles field', () => {
      const wrapper = mountWithBody()
      const column = columnOf(wrapper, '#append-roles-checkbox')
      expect(column).not.toBeNull()
      expect(column.querySelector('#roles-picker')).not.toBeNull()
    })

    it('offers the access scope field and its append checkbox to technicians only', () => {
      expect(mountWithBody().find('#access-scopes-picker').exists()).toBe(true)
      expect(mountWithBody().find('#append-access-scopes-checkbox').exists()).toBe(true)
      const requester = mountWithBody({ type: 'requester' })
      expect(requester.find('#access-scopes-picker').exists()).toBe(false)
    })

    it('hides an append checkbox together with its hidden field', () => {
      mockHiddenFields.current = ['groups']
      const wrapper = mountWithBody()
      expect(wrapper.find('#append-groups-checkbox').exists()).toBe(false)
      expect(wrapper.find('#append-roles-checkbox').exists()).toBe(true)
    })
  })

  describe('append flags', () => {
    it('offers every append option up front, before any field is touched', () => {
      const wrapper = mount()
      expect(wrapper.vm.appendOptions.map((o) => o.flag)).toEqual([
        'appendGroups',
        'appendRoles',
        'appendAccessScopes',
      ])
    })

    it('drops an append option when the admin hid its field', () => {
      // getHiddenFields returns paramNames, not inputTypes.
      mockHiddenFields.current = ['groups']
      const wrapper = mount()
      expect(wrapper.vm.appendOptions.map((o) => o.flag)).toEqual([
        'appendRoles',
        'appendAccessScopes',
      ])
    })

    it('offers no scope append option', () => {
      const wrapper = mount()
      expect(wrapper.vm.appendOptions.map((o) => o.flag)).not.toContain('appendScope')
    })

    it('offers no roles append option for requesters without the project license', () => {
      mockLicenseState.hasProjectRequesterLicense = false
      const wrapper = mount({ type: 'requester' })
      expect(wrapper.vm.appendOptions.map((o) => o.flag)).toEqual(['appendGroups'])
    })

    it('keeps the append flags out of the update map', () => {
      const wrapper = mount()
      wrapper.vm.toggleField([1, 2], 'groups')
      wrapper.vm.handleAppendChange('appendGroups', { target: { checked: true } })
      expect(wrapper.vm.buildUpdateMap()).toEqual({ groups: [1, 2] })
    })

    it('sends append=false by default so values replace rather than merge', () => {
      const wrapper = mount()
      wrapper.vm.toggleField([1, 2], 'groups')
      expect(wrapper.vm.buildAppendOptions()).toEqual({
        appendGroups: false,
        appendRoles: false,
        appendAccessScopes: false,
      })
    })

    it('sends append=true once the checkbox is ticked', () => {
      const wrapper = mount()
      wrapper.vm.toggleField([1, 2], 'groups')
      wrapper.vm.handleAppendChange('appendGroups', { target: { checked: true } })
      expect(wrapper.vm.buildAppendOptions()).toMatchObject({ appendGroups: true })
    })

    it('keeps an append flag false when its field was never touched', () => {
      const wrapper = mount()
      wrapper.vm.toggleField([1, 2], 'groups')
      wrapper.vm.handleAppendChange('appendRoles', { target: { checked: true } })
      expect(wrapper.vm.buildAppendOptions().appendRoles).toBe(false)
    })
  })

  describe('date and time formats', () => {
    it('converts a picked date format to the Java format the server stores', () => {
      const wrapper = mount()
      wrapper.vm.toggleField('DD/MM/YYYY', 'dateFormat')
      expect(wrapper.vm.buildUpdateMap()).toEqual({ dateFormat: 'jdf_DD/MM/YYYY' })
    })

    it('converts time and date-time formats too', () => {
      const wrapper = mount()
      wrapper.vm.toggleField('hh:mm A', 'timeFormat')
      wrapper.vm.toggleField('DD/MM/YYYY hh:mm A', 'dateTimeFormat')
      const updateMap = wrapper.vm.buildUpdateMap()
      expect(updateMap.timeFormat).toBe('jdf_hh:mm A')
      expect(updateMap.dateTimeFormat).toBe('jdf_DD/MM/YYYY hh:mm A')
    })

    it('leaves an untouched format out of the update map', () => {
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      expect('dateFormat' in wrapper.vm.buildUpdateMap()).toBe(false)
    })
  })

  describe('company normalisation', () => {
    it('wraps a single requester company in an array for companyIds', () => {
      const wrapper = mount({ type: 'requester' })
      expect(wrapper.vm.normalizeCompany(9)).toEqual([9])
    })

    it('passes a technician company list through', () => {
      const wrapper = mount()
      expect(wrapper.vm.normalizeCompany([9, 10])).toEqual([9, 10])
    })

    it('treats an empty selection as untouched', () => {
      const wrapper = mount()
      expect(wrapper.vm.normalizeCompany([])).toBeUndefined()
      expect(wrapper.vm.normalizeCompany(undefined)).toBeUndefined()
    })
  })

  describe('field availability', () => {
    it('hides a field the admin hid on the User form', () => {
      // The store hides by paramName (`managerId`), while the template asks by
      // inputType (`manager`) — the guard has to bridge the two.
      mockHiddenFields.current = ['managerId']
      const wrapper = mount()
      expect(wrapper.vm.isFieldAvailable('manager')).toBe(false)
      expect(wrapper.vm.isFieldAvailable('location')).toBe(true)
    })

    it('ignores an inputType that happens to appear in the hidden list', () => {
      mockHiddenFields.current = ['manager']
      expect(mount().vm.isFieldAvailable('manager')).toBe(true)
    })

    it('hides a field absent from the User form definition', () => {
      mockUserFields.mockReturnValue([systemField(['location', 'locationId'])])
      const wrapper = mount()
      expect(wrapper.vm.isFieldAvailable('location')).toBe(true)
      expect(wrapper.vm.isFieldAvailable('manager')).toBe(false)
    })

    it('falls back to showing every field when the User form has not loaded', () => {
      mockUserFields.mockReturnValue([])
      const wrapper = mount()
      expect(wrapper.vm.isFieldAvailable('manager')).toBe(true)
    })
  })

  describe('requester vs technician field sets', () => {
    it('excludes technician-only booleans for a requester', () => {
      const wrapper = mount({ type: 'requester' })
      const paramNames = wrapper.vm.switchFields.map((f) => f.paramName)
      expect(paramNames).toContain('allowToLogin')
      expect(paramNames).toContain('allowDelegateApproval')
      expect(paramNames).not.toContain('verified')
      expect(paramNames).not.toContain('doNotDisturb')
      expect(paramNames).not.toContain('allowWorkDelegationForSelf')
    })

    it('includes technician-only booleans for a technician', () => {
      const wrapper = mount({ type: 'technician' })
      const paramNames = wrapper.vm.switchFields.map((f) => f.paramName)
      expect(paramNames).toContain('doNotDisturb')
      expect(paramNames).toContain('allowWorkDelegationForSelf')
      expect(paramNames).toContain('allowWorkDelegationForTeam')
    })

    it('never offers Verified, even when the User form has it', () => {
      // Verification happens through the emailed link, never by an admin flipping the flag.
      expect(mount({ type: 'technician' }).vm.switchFields.map((f) => f.paramName)).not.toContain(
        'verified'
      )
    })

    it('labels switch fields with the title the User form gives them', () => {
      mockUserFields.mockReturnValue([
        { ...systemField(['do_not_disturb', 'doNotDisturb']), title: 'Do Not Disturb' },
        {
          ...systemField(['allow_delegate_work', 'allowWorkDelegationForSelf']),
          title: 'Allow to Configure Work Delegation for Self',
        },
        {
          ...systemField(['allow_delegate_team_work', 'allowWorkDelegationForTeam']),
          title: 'Allow to Configure Work Delegation for Team',
        },
      ])
      const labels = Object.fromEntries(
        mount({ type: 'technician' }).vm.switchFields.map((f) => [f.paramName, f.label])
      )
      expect(labels.doNotDisturb).toBe('Do Not Disturb')
      expect(labels.allowWorkDelegationForSelf).toBe('Allow to Configure Work Delegation for Self')
      expect(labels.allowWorkDelegationForTeam).toBe('Allow to Configure Work Delegation for Team')
    })

    it('falls back to the translation key when the User form has not loaded', () => {
      mockUserFields.mockReturnValue([])
      const labels = Object.fromEntries(
        mount({ type: 'technician' }).vm.switchFields.map((f) => [f.paramName, f.label])
      )
      expect(labels.doNotDisturb).toBe('do_not_disturb')
      expect(labels.allowDelegateApprovalTeam).toBe('allow_delegate_approval_team')
    })

    it('offers restrict-to-own-company only when MSP is enabled', () => {
      mockMspState.enableMsp = false
      const wrapper = mount({ type: 'technician' })
      expect(wrapper.vm.switchFields.map((f) => f.paramName)).not.toContain(
        'restrictedCompanyAccess'
      )
    })

    it('hides roles for a requester without a project requester license', () => {
      mockLicenseState.hasProjectRequesterLicense = false
      expect(mount({ type: 'requester' }).vm.rolesAvailable).toBe(false)
    })

    it('shows roles for a requester with a project requester license', () => {
      mockLicenseState.hasProjectRequesterLicense = true
      expect(mount({ type: 'requester' }).vm.rolesAvailable).toBe(true)
    })

    it('always shows roles for a technician', () => {
      expect(mount({ type: 'technician' }).vm.rolesAvailable).toBe(true)
    })
  })

  describe('license type', () => {
    it('offers license type to technicians, unlocked from the product license', () => {
      mockUserFields.mockReturnValue([systemField(['user_license_type', 'licenseType'])])
      const picker = mount().findComponent({ name: 'LicensePicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.attributes('lock-to-license')).toBe('false')
    })

    it('never offers license type to requesters', () => {
      mockUserFields.mockReturnValue([systemField(['user_license_type', 'licenseType'])])
      expect(mount({ type: 'requester' }).findComponent({ name: 'LicensePicker' }).exists()).toBe(
        false
      )
    })

    it('hides license type when the admin hid it on the User form', () => {
      mockHiddenFields.current = ['licenseType']
      expect(mount().vm.isFieldAvailable('user_license_type')).toBe(false)
    })

    it('sends the picked license type and drops it again when cleared', () => {
      const wrapper = mount()
      wrapper.vm.toggleField('concurrent_user', 'licenseType')
      expect(wrapper.vm.buildUpdateMap()).toEqual({ licenseType: 'concurrent_user' })
      wrapper.vm.toggleField(undefined, 'licenseType')
      expect(wrapper.vm.buildUpdateMap()).toEqual({})
    })
  })

  describe('custom fields', () => {
    it('offers only bulk-updatable, non-system-managed custom fields', () => {
      mockUserFields.mockReturnValue([
        ...ALL_SUPPORTED_SYSTEM_FIELDS,
        { id: 101, type: 'text', isSystemField: false, attributes: {} },
        { id: 102, type: 'upload', isSystemField: false, attributes: {} },
        { id: 103, type: 'text', isSystemField: false, attributes: { systemManagedField: true } },
      ])
      const wrapper = mount()
      expect(wrapper.vm.customFields.map((f) => f.id)).toEqual([101])
    })

    it('marks custom fields optional so a partial update never trips validation', () => {
      mockUserFields.mockReturnValue([
        { id: 101, type: 'text', isSystemField: false, required: true, attributes: {} },
      ])
      expect(mount().vm.customFields[0].required).toBe(false)
    })

    it('collects custom field values under fieldValueDetails', () => {
      const wrapper = mount()
      wrapper.vm.handleCustomFieldChange({ 101: 'hello' })
      expect(wrapper.vm.buildUpdateMap()).toEqual({ fieldValueDetails: { 101: 'hello' } })
    })

    it('drops blank custom field values instead of clearing them on every user', () => {
      const wrapper = mount()
      wrapper.vm.handleCustomFieldChange({ 101: 'hello', 102: '', 103: null, 104: undefined })
      expect(wrapper.vm.buildUpdateMap().fieldValueDetails).toEqual({ 101: 'hello' })
    })

    it('omits fieldValueDetails entirely when no custom field was touched', () => {
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      expect('fieldValueDetails' in wrapper.vm.buildUpdateMap()).toBe(false)
    })

    it('remounts FormConsumer on reset so no stale value survives a reopen', () => {
      const wrapper = mount()
      const before = wrapper.vm.customFieldsRenderCount
      wrapper.vm.handleCustomFieldChange({ 101: 'hello' })
      wrapper.vm.open()
      expect(wrapper.vm.customFieldValues).toEqual({})
      expect(wrapper.vm.customFieldsRenderCount).toBeGreaterThan(before)
    })

    it('sends a custom field edit', () => {
      const wrapper = mount()
      wrapper.vm.handleCustomFieldChange({ 101: 'hello' })
      expect(wrapper.vm.buildUpdateMap()).toEqual({ fieldValueDetails: { 101: 'hello' } })
    })

    // FormConsumer emits each field's default on mount, so a number field reports 0 before the
    // admin has touched anything. Sending it would zero that field on every selected user.
    it('ignores the 0 a number field reports as its default', () => {
      const wrapper = mount()
      wrapper.vm.handleCustomFieldChange({ 322: 0, 324: 0 })
      expect('fieldValueDetails' in wrapper.vm.buildUpdateMap()).toBe(false)
      expect('fieldValueDetails' in wrapper.vm.buildUpdateMap()).toBe(false)
    })

    it('sends a real number edit without the untouched defaults beside it', () => {
      const wrapper = mount()
      wrapper.vm.handleCustomFieldChange({ 322: 0, 324: 0 })
      wrapper.vm.handleCustomFieldChange({ 324: 15 })
      wrapper.vm.toggleField('9999999999', 'contactNo')
      expect(wrapper.vm.buildUpdateMap()).toEqual({
        contactNo: '9999999999',
        fieldValueDetails: { 324: 15 },
      })
    })
  })

  describe('access scopes', () => {
    it('travels in the update map like roles do', () => {
      const wrapper = mount()
      wrapper.vm.toggleField([4, 5], 'accessScopes')
      expect(wrapper.vm.buildUpdateMap()).toEqual({ accessScopes: [4, 5] })
    })

    it('drops the key again when every scope is cleared', () => {
      const wrapper = mount()
      wrapper.vm.toggleField([4], 'accessScopes')
      wrapper.vm.toggleField(undefined, 'accessScopes')
      expect(wrapper.vm.buildUpdateMap()).toEqual({})
    })

    it('replaces by default and appends once the checkbox is ticked', () => {
      const wrapper = mount()
      wrapper.vm.toggleField([4], 'accessScopes')
      expect(wrapper.vm.buildAppendOptions()).toMatchObject({ appendAccessScopes: false })
      wrapper.vm.handleAppendChange('appendAccessScopes', { target: { checked: true } })
      expect(wrapper.vm.buildAppendOptions()).toMatchObject({ appendAccessScopes: true })
    })

    it('keeps the append flag false when no scope was picked', () => {
      const wrapper = mount()
      wrapper.vm.handleAppendChange('appendAccessScopes', { target: { checked: true } })
      expect(wrapper.vm.buildAppendOptions()).toMatchObject({ appendAccessScopes: false })
    })

    it('offers the append option to technicians only', () => {
      expect(mount().vm.appendOptions.map((o) => o.flag)).toContain('appendAccessScopes')
      expect(mount({ type: 'requester' }).vm.appendOptions.map((o) => o.flag)).not.toContain(
        'appendAccessScopes'
      )
    })

    it('sends the scopes with the single bulk update call', async () => {
      const wrapper = mount()
      wrapper.vm.toggleField([4], 'accessScopes')
      wrapper.vm.handleFormSubmit()
      await flushPromises()
      expect(mockBulkUpdateUserApi).toHaveBeenCalledTimes(1)
      expect(mockBulkUpdateUserApi).toHaveBeenCalledWith(
        'technician',
        [1, 2],
        { accessScopes: [4] },
        { appendGroups: false, appendRoles: false, appendAccessScopes: false }
      )
    })
  })

  describe('submit', () => {
    it('sends only the touched fields to the bulk update API', async () => {
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      wrapper.vm.toggleField(false, 'allowToLogin')
      wrapper.vm.handleFormSubmit()
      await flushPromises()
      expect(mockBulkUpdateUserApi).toHaveBeenCalledWith(
        'technician',
        [1, 2],
        { locationId: 7, allowToLogin: false },
        { appendGroups: false, appendRoles: false, appendAccessScopes: false }
      )
    })

    it('closes the drawer and refreshes on success', async () => {
      const wrapper = mount()
      wrapper.vm.open()
      wrapper.vm.toggleField(7, 'locationId')
      wrapper.vm.handleFormSubmit()
      await flushPromises()
      expect(wrapper.vm.showForm).toBe(false)
      expect(wrapper.emitted('done')).toBeTruthy()
    })

    it('resets the form after a successful submit', async () => {
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      wrapper.vm.handleFormSubmit()
      await flushPromises()
      expect(wrapper.vm.formData).toEqual({})
    })

    it('reports per-user failures to the error drawer', async () => {
      mockBulkUpdateUserApi.mockResolvedValueOnce({
        failed: [{ id: 2, message: 'license limit reached' }],
      })
      const wrapper = mount()
      wrapper.vm.toggleField([3], 'roles')
      wrapper.vm.handleFormSubmit()
      await flushPromises()
      expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
        { id: 2, message: 'license limit reached' },
      ])
    })

    it('emits an empty error list when every user succeeded', async () => {
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      wrapper.vm.handleFormSubmit()
      await flushPromises()
      expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([])
    })

    it('stops the spinner when the request fails', async () => {
      mockBulkUpdateUserApi.mockRejectedValueOnce(new Error('boom'))
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      wrapper.vm.handleFormSubmit()
      await flushPromises()
      expect(wrapper.vm.processing).toBe(false)
    })

    it('keeps the drawer open and the edits intact when the request fails', async () => {
      mockBulkUpdateUserApi.mockRejectedValueOnce(new Error('boom'))
      const wrapper = mount()
      wrapper.vm.open()
      wrapper.vm.toggleField(7, 'locationId')
      wrapper.vm.handleFormSubmit()
      await flushPromises()
      expect(wrapper.vm.showForm).toBe(true)
      expect(wrapper.vm.formData).toEqual({ locationId: 7 })
    })

    it('surfaces the server message when the whole request fails', async () => {
      // The request is sent with notify:false, so nothing else would tell the user.
      mockBulkUpdateUserApi.mockRejectedValueOnce({
        response: { data: { userMessage: 'Insufficient privileges' } },
      })
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      wrapper.vm.handleFormSubmit()
      await flushPromises()
      expect(mockErrorToast).toHaveBeenCalledWith('Insufficient privileges')
    })

    it('falls back to a generic message when the failure carries none', async () => {
      mockBulkUpdateUserApi.mockRejectedValueOnce(new Error('boom'))
      const wrapper = mount()
      wrapper.vm.toggleField(7, 'locationId')
      wrapper.vm.handleFormSubmit()
      await flushPromises()
      expect(mockErrorToast).toHaveBeenCalledWith('unable_to_connect_server')
    })

    it('discards edits when the drawer is cancelled', () => {
      const wrapper = mount()
      wrapper.vm.open()
      wrapper.vm.toggleField(7, 'locationId')
      wrapper.vm.handleCancel()
      expect(wrapper.vm.showForm).toBe(false)
      expect(wrapper.vm.formData).toEqual({})
    })
  })
})
