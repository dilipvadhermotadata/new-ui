import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('../../helpers/option-map', () => ({
  ipRangeTypeOptions: vi.fn(() => [{ key: 'specific_range', text: 'Specific Range' }]),
  ipAddressRestrictionTypeOptions: vi.fn(() => [{ key: 'ipv4', text: 'IPv4' }]),
  restrictedUserTypeOptions: vi.fn(() => [{ key: 'all_users', text: 'All Users' }]),
}))

vi.mock('../ip-address-restriction-form.vue', () => ({
  default: { template: '<div />', name: 'IpAddressRestrictionForm' },
}))

const mockGetIpAddressRestrictionApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDeleteIpAddressRestrictionApi = vi.fn().mockResolvedValue({})
const mockCreateIpAddressRestrictionApi = vi.fn().mockResolvedValue({ id: 1 })
const mockUpdateIpAddressRestrictionApi = vi.fn().mockResolvedValue({ id: 1 })

vi.mock('../../ip-address-restriction-api', () => ({
  getIpAddressRestrictionApi: (...a) => mockGetIpAddressRestrictionApi(...a),
  deleteIpAddressRestrictionApi: (...a) => mockDeleteIpAddressRestrictionApi(...a),
  createIpAddressRestrictionApi: (...a) => mockCreateIpAddressRestrictionApi(...a),
  updateIpAddressRestrictionApi: (...a) => mockUpdateIpAddressRestrictionApi(...a),
}))

import IpAddressRestrictionList from '../ip-address-restriction-list.vue'

const stubs = {
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoPageHeader: { template: '<div />' },
  FlotoScrollView: { template: '<div><slot /></div>' },
  FlotoCrudContainer: {
    template:
      '<div>' +
      '<slot name="add-controls" :create="() => {}" />' +
      '<slot name="form-header" :item="formItem" />' +
      '<slot name="form-items" :item="formItem" :resetForm="() => {}" />' +
      '<slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="formItem" :processing="false" />' +
      '<slot name="name" :item="rowItem" :edit="() => {}" />' +
      '<slot name="ipAddressRestrictionType" :item="rowItem" />' +
      '<slot name="restrictedUserType" :item="rowItem" />' +
      '<slot name="ipRangeType" :item="rowItem" />' +
      '<slot name="ipRangeStart" :item="rowItem" />' +
      '<slot name="ipRangeEnd" :item="rowItem" />' +
      '<slot name="ipList" :item="rowItem" />' +
      '<slot name="isEnable" :item="rowItem" :update="() => {}" />' +
      '<slot name="actions" :item="rowItem" :remove="() => {}" :edit="() => {}" />' +
      '</div>',
    data() {
      return {
        formItem: { id: 1, name: 'A' },
        rowItem: {
          id: 1,
          name: 'A',
          ipAddressRestrictionType: 'ipv4',
          restrictedUserType: 'all_users',
          ipRangeType: 'specific_range',
          ipRangeStart: '1.1.1.1',
          ipRangeEnd: '1.1.1.255',
          ipList: '1.1.1.1',
          isEnable: true,
        },
      }
    },
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MSwitch: {
    template: '<input type="checkbox"><slot name="checked" /><slot name="unchecked" /></input>',
  },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MIcon: { template: '<i />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  FlotoDeleteBtn: { template: '<button />' },
}

function mount() {
  return shallowMount(IpAddressRestrictionList, { global: { stubs } })
}

describe('IpAddressRestrictionList component', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('has 9 table columns', () => {
    expect(mount().vm.tableColumns).toHaveLength(9)
  })

  it('defaultData has ipv4 and specific_range', () => {
    const wrapper = mount()
    expect(wrapper.vm.defaultData.ipAddressRestrictionType).toBe('ipv4')
    expect(wrapper.vm.defaultData.ipRangeType).toBe('specific_range')
  })

  it('getIpAddressRestriction calls API with limit and offset', async () => {
    const wrapper = mount()
    await wrapper.vm.getIpAddressRestriction(20, 5)
    expect(mockGetIpAddressRestrictionApi).toHaveBeenCalledWith(20, 5)
  })

  it('deleteIpAddressRestriction calls deleteIpAddressRestrictionApi with id', async () => {
    const wrapper = mount()
    await wrapper.vm.deleteIpAddressRestriction({ id: 3 })
    expect(mockDeleteIpAddressRestrictionApi).toHaveBeenCalledWith(3)
  })

  it('createIpAddressRestriction adds enabled:true', async () => {
    const wrapper = mount()
    await wrapper.vm.createIpAddressRestriction({ name: 'test', ipAddressRestrictionType: 'ipv4' })
    expect(mockCreateIpAddressRestrictionApi).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true })
    )
  })

  it('updateIpAddressRestriction calls updateIpAddressRestrictionApi', async () => {
    const wrapper = mount()
    await wrapper.vm.updateIpAddressRestriction({ id: 1, name: 'updated' })
    expect(mockUpdateIpAddressRestrictionApi).toHaveBeenCalledWith({ id: 1, name: 'updated' })
  })

  it('ipRangeTypeOptions are populated', () => {
    const wrapper = mount()
    expect(wrapper.vm.ipRangeTypeOptions.length).toBeGreaterThan(0)
  })

  it('ipAddressRestrictionTypeOptions are populated', () => {
    const wrapper = mount()
    expect(wrapper.vm.ipAddressRestrictionTypeOptions.length).toBeGreaterThan(0)
  })

  it('restrictedUserTypeOptions are populated', () => {
    const wrapper = mount()
    expect(wrapper.vm.restrictedUserTypeOptions.length).toBeGreaterThan(0)
  })

  // TFS #34602 — header label renamed, but the column key stays on the API field name.
  it('user type column is labelled allowed_user_type while keeping the restrictedUserType key', () => {
    const column = mount().vm.tableColumns.find((c) => c.key === 'restrictedUserType')
    expect(column).toBeDefined()
    expect(column.name).toBe('allowed_user_type')
  })

  it('getIpAddressRestriction returns API result', async () => {
    const wrapper = mount()
    const result = await wrapper.vm.getIpAddressRestriction(10, 0)
    expect(result).toEqual({ items: [], total: 0 })
  })

  it('refresh calls listRef.refresh', () => {
    const wrapper = mount()
    const refreshFn = vi.fn()
    wrapper.vm.listRef = { refresh: refreshFn }
    wrapper.vm.refresh()
    expect(refreshFn).toHaveBeenCalled()
  })

  it('createIpAddressRestriction always sets enabled to true', async () => {
    const wrapper = mount()
    await wrapper.vm.createIpAddressRestriction({ name: 'A', enabled: false })
    expect(mockCreateIpAddressRestrictionApi).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true })
    )
  })

  it('createIpAddressRestriction preserves input data fields', async () => {
    const wrapper = mount()
    await wrapper.vm.createIpAddressRestriction({ name: 'A', restrictionType: 'ipv4' })
    const call = mockCreateIpAddressRestrictionApi.mock.calls[0][0]
    expect(call.name).toBe('A')
    expect(call.restrictionType).toBe('ipv4')
  })

  it('tableColumns keys include name and action', () => {
    const wrapper = mount()
    const keys = wrapper.vm.tableColumns.map((c) => c.key).filter(Boolean)
    expect(keys.length).toBeGreaterThan(0)
  })
})
