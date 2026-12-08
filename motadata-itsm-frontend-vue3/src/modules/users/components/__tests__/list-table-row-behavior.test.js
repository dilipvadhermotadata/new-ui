import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const { getModuleRoute } = vi.hoisted(() => ({
  getModuleRoute: vi.fn((...a) => ({ route: a })),
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }) }))
vi.mock('@/composables/useModules', () => ({ useModules: () => ({ getModuleRoute }) }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

import ListTableRow from '../list-table-row.vue'

const stub = (name, props = ['modelValue']) => ({ name, props, template: '<div />' })
const stubs = {
  FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
  FlotoUserAvatar: stub('FlotoUserAvatar', ['avatar']),
  TechnicianAvailabilityStatus: stub('TechnicianAvailabilityStatus', ['userId', 'userName']),
  MCheckbox: { name: 'MCheckbox', props: ['checked'], emits: ['change'], template: '<input />' },
  FlotoDepartmentPicker: stub('FlotoDepartmentPicker'),
  FlotoTimeZonePicker: stub('FlotoTimeZonePicker'),
  FlotoTechnicianGroupPicker: stub('FlotoTechnicianGroupPicker'),
  FlotoRequesterGroupPicker: stub('FlotoRequesterGroupPicker'),
  FlotoSupportLevelPicker: stub('FlotoSupportLevelPicker'),
  SelectedItemPills: stub('SelectedItemPills', ['value']),
  AccessScopePicker: stub('AccessScopePicker', ['modelValue', 'groupAccessScopes', 'options']),
  ListTableCustomFieldValue: stub('ListTableCustomFieldValue', ['column', 'item', 'moduleName']),
  SsoConfigPicker: stub('SsoConfigPicker'),
}

let wrappers = []
const mountRow = (key, props = {}) => {
  const w = shallowMount(ListTableRow, {
    props: {
      index: 3,
      selectable: false,
      columnWidths: [],
      moduleName: 'technician',
      item: { id: 1, name: 'Ann' },
      selectedItemIds: [],
      onRowClick: vi.fn(),
      toggleSelectItem: vi.fn(),
      update: vi.fn(),
      columns: [{ key }],
      ...props,
    },
    global: { stubs },
  })
  wrappers.push(w)
  return w
}
const cell = (w) => w.find('td').text()

afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.clearAllMocks()
})

describe('plain text columns fall back to a dash when empty', () => {
  it.each([
    ['email', 'email', 'a@b.co'],
    ['userLogOnName', 'userLogOnName', 'ann'],
    ['contactNo', 'contactNo', '123'],
    ['altContactNo1', 'altContactNo1', '456'],
    ['altContactNo2', 'altContactNo2', '789'],
    ['blockedReason', 'blockedReason', 'abuse'],
  ])('%s', (key, field, value) => {
    expect(cell(mountRow(key, { item: { id: 1, [field]: value } }))).toBe(value)
    expect(cell(mountRow(key, { item: { id: 1 } }))).toBe('---')
  })

  it('licenseType is translated', () => {
    expect(cell(mountRow('licenseType', { item: { id: 1, licenseType: 'full' } }))).toBe('tc:full')
  })
})

describe('boolean columns', () => {
  it.each([
    'allowToLogin',
    'doNotDisturb',
    'vip',
    'allowDelegateApprovalTeam',
    'allowDelegateApproval',
    'allowWorkDelegationForSelf',
    'allowWorkDelegationForTeam',
  ])('%s shows yes/no', (key) => {
    expect(cell(mountRow(key, { item: { id: 1, [key]: true } }))).toBe('tc:yes')
    expect(cell(mountRow(key, { item: { id: 1, [key]: false } }))).toBe('tc:no')
  })

  it('blocked column shows blocked/unblocked', () => {
    expect(cell(mountRow('blocked', { item: { id: 1, blocked: true } }))).toBe('tc:blocked')
    expect(cell(mountRow('blocked', { item: { id: 1, blocked: false } }))).toBe('tc:unblocked')
  })
})

describe('lookup columns', () => {
  it('locationId resolves the location name', () => {
    const locationList = [{ id: 2, name: 'HQ' }]
    expect(cell(mountRow('locationId', { item: { id: 1, location: 2 }, locationList }))).toBe('HQ')
    expect(cell(mountRow('locationId', { item: { id: 1, location: 9 }, locationList }))).toBe('---')
    expect(cell(mountRow('locationId', { item: { id: 1 }, locationList }))).toBe('---')
  })

  it('managerId resolves the manager name', () => {
    const managerList = [{ id: 2, name: 'Mia' }]
    expect(cell(mountRow('managerId', { item: { id: 1, managerId: 2 }, managerList }))).toBe('Mia')
    expect(cell(mountRow('managerId', { item: { id: 1, managerId: 9 }, managerList }))).toBe('---')
  })

  it('companyId joins matching companies and ignores unknown ids', () => {
    const companyList = [
      { id: 1, displayName: 'A' },
      { id: 2, displayName: 'B' },
    ]
    expect(
      cell(mountRow('companyId', { item: { id: 1, companyId: [1, 2, 3] }, companyList }))
    ).toBe('A, B')
    expect(cell(mountRow('companyId', { item: { id: 1, companyId: [3] }, companyList }))).toBe(
      '---'
    )
  })

  it('roles uses requesterRoles for requesters and renders pills only when something resolves', () => {
    const roleList = [{ id: 1, name: 'Admin' }]
    const t = mountRow('roles', { item: { id: 1, roles: [1], requesterRoles: [] }, roleList })
    expect(t.findComponent({ name: 'SelectedItemPills' }).props('value')).toEqual(['Admin'])
    const r = mountRow('roles', {
      moduleName: 'requester',
      item: { id: 1, roles: [], requesterRoles: [1] },
      roleList,
    })
    expect(r.findComponent({ name: 'SelectedItemPills' }).props('value')).toEqual(['Admin'])
    const none = mountRow('roles', { item: { id: 1, roles: [5] }, roleList })
    expect(none.findComponent({ name: 'SelectedItemPills' }).exists()).toBe(false)
    expect(cell(none)).toBe('---')
  })
})

describe('picker columns pass the right model', () => {
  it.each([
    ['departmentId', 'FlotoDepartmentPicker', { department: 4 }, 4],
    ['timezone', 'FlotoTimeZonePicker', { timezone: 'UTC' }, 'UTC'],
    ['usersupportLevel', 'FlotoSupportLevelPicker', { supportLevel: [1] }, [1]],
    ['ssoConfigId', 'SsoConfigPicker', { ssoConfigId: 8 }, 8],
  ])('%s', (key, comp, item, expected) => {
    const w = mountRow(key, { item: { id: 1, ...item } })
    expect(w.findComponent({ name: comp }).props('modelValue')).toEqual(expected)
  })

  it('ssoConfigId shows a dash with no config', () => {
    const w = mountRow('ssoConfigId')
    expect(w.findComponent({ name: 'SsoConfigPicker' }).exists()).toBe(false)
    expect(cell(w)).toBe('---')
  })

  it.each([
    ['technician', 'FlotoTechnicianGroupPicker', 'FlotoRequesterGroupPicker', [1]],
    ['requester', 'FlotoRequesterGroupPicker', 'FlotoTechnicianGroupPicker', [2]],
  ])('usertechgroup for %s shows only its own group picker', (moduleName, shown, hidden, model) => {
    const w = mountRow('usertechgroup', {
      moduleName,
      item: { id: 1, groups: [1], requesterGroupId: [2] },
    })
    expect(w.findComponent({ name: shown }).props('modelValue')).toEqual(model)
    expect(w.findComponent({ name: hidden }).exists()).toBe(false)
  })

  it('accessScopes shows the scope picker for technicians only', () => {
    const options = [{ id: 1 }]
    const tech = mountRow('accessScopes', {
      item: { id: 1, accessScopes: [1], groupAccessScopes: [2] },
      customScopeOptions: options,
    })
    const picker = tech.findComponent({ name: 'AccessScopePicker' })
    expect(picker.props()).toMatchObject({ modelValue: [1], groupAccessScopes: [2], options })
    const req = mountRow('accessScopes', { moduleName: 'requester' })
    expect(req.findComponent({ name: 'AccessScopePicker' }).exists()).toBe(false)
  })
})

describe('activationStartTime', () => {
  it('formats the date when set and dashes otherwise', () => {
    expect(
      cell(mountRow('activationStartTime', { item: { id: 1, activationStartTime: 99 } }))
    ).toBe('dt:99')
    expect(cell(mountRow('activationStartTime'))).toBe('---')
  })
})

describe('column dispatch', () => {
  it('numeric keys render the custom-field value component', () => {
    const column = { key: '123' }
    const w = mountRow('123', { columns: [column] })
    expect(w.findComponent({ name: 'ListTableCustomFieldValue' }).props()).toMatchObject({
      column,
      moduleName: 'technician',
    })
  })

  it('an unknown key shows the missing-slot marker', () => {
    expect(cell(mountRow('mystery'))).toBe('Column Slot Missing!')
  })

  it('sets width only for columns that have one', () => {
    const w = mountRow('email', {
      columns: [{ key: 'email' }, { key: 'vip' }],
      columnWidths: [120],
    })
    const [a, b] = w.findAll('td')
    expect(a.attributes('style')).toContain('width: 120px')
    expect(b.attributes('style') || '').not.toContain('width')
  })
})

describe('name column', () => {
  const editRoute = (item, extra = {}) =>
    mountRow('name', {
      item: { id: 7, name: 'Ann', avatar: 'av', ...item },
      ...extra,
    })

  it('links technicians to the edit page with an availability status', () => {
    const w = editRoute({})
    expect(getModuleRoute).toHaveBeenCalledWith('users', 'edit', {
      params: { id: 7, userType: 'technician' },
    })
    expect(w.findComponent({ name: 'TechnicianAvailabilityStatus' }).props()).toMatchObject({
      userId: 7,
      userName: 'Ann',
    })
  })

  it('shows requesters as a plain linked name', () => {
    const w = editRoute({}, { moduleName: 'requester' })
    expect(w.findComponent({ name: 'FlotoLink' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'TechnicianAvailabilityStatus' }).exists()).toBe(false)
    expect(cell(w)).toBe('Ann')
  })

  it.each([
    ['archived', { archived: true }],
    ['anonymised', { anonymizeStatus: 'completed' }],
  ])('%s users are not linked', (_n, item) => {
    const w = editRoute(item)
    expect(w.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'FlotoUserAvatar' }).props('avatar')).toBe('av')
    expect(cell(w)).toBe('Ann')
  })

  it('a pending anonymisation still links', () => {
    expect(
      editRoute({ anonymizeStatus: 'requested' }).findComponent({ name: 'FlotoLink' }).exists()
    ).toBe(true)
  })
})

describe('row behaviour', () => {
  it('clicking the row reports the item', async () => {
    const onRowClick = vi.fn()
    const item = { id: 1 }
    await mountRow('email', { onRowClick, item }).find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(item)
  })

  it.each([
    ['selected', { selectedItemIds: [1] }, true],
    ['active', { activeItem: { id: 1 } }, true],
    ['neither', { selectedItemIds: [2], activeItem: { id: 2 } }, false],
  ])('%s row highlight', (_n, props, active) => {
    expect(mountRow('email', props).find('tr').classes('active-item')).toBe(active)
  })

  it('checkbox reflects selection and toggles the item', () => {
    const toggleSelectItem = vi.fn()
    const item = { id: 1 }
    const w = mountRow('email', { selectable: true, selectedItemIds: [1], toggleSelectItem, item })
    const box = w.findComponent({ name: 'MCheckbox' })
    expect(box.props('checked')).toBe(true)
    box.vm.$emit('change')
    expect(toggleSelectItem).toHaveBeenCalledWith(item)
  })

  it('renders the status and actions slots with the item', () => {
    const item = { id: 1 }
    const w = shallowMount(ListTableRow, {
      props: {
        index: 0,
        selectable: false,
        columnWidths: [],
        moduleName: 'technician',
        item,
        selectedItemIds: [],
        onRowClick: vi.fn(),
        toggleSelectItem: vi.fn(),
        update: vi.fn(),
        columns: [],
      },
      slots: {
        status: '<template #status="{ item }"><td class="s">s{{ item.id }}</td></template>',
        actions: '<template #actions="{ item }"><td class="a">a{{ item.id }}</td></template>',
      },
      global: { stubs },
    })
    wrappers.push(w)
    expect(w.find('.s').text()).toBe('s1')
    expect(w.find('.a').text()).toBe('a1')
  })
})
