import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@components/table/list-table-custom-field-value.vue', () => ({
  default: {
    name: 'ListTableCustomFieldValue',
    props: ['moduleName', 'column', 'item'],
    template: '<span class="custom-field-stub" />',
  },
}))

import UserPickerCell from '../user-picker-cell.vue'

const mountCell = (key, item = {}, extra = {}) =>
  mount(UserPickerCell, {
    props: { type: 'requester', column: { key }, item: { id: 1, ...item }, ...extra },
  })

describe('UserPickerCell', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each(['contactNo', 'altContactNo1', 'altContactNo2'])('renders %s value', (key) => {
    const wrapper = mountCell(key, { [key]: '+91 99999' })
    expect(wrapper.text()).toBe('+91 99999')
    expect(wrapper.find('.ltr-value').exists()).toBe(true)
  })

  it('renders --- for an empty contact number', () => {
    expect(mountCell('altContactNo1').text()).toBe('---')
  })

  it('resolves the manager name from managerMap', () => {
    const wrapper = mountCell('managerId', { managerId: 7 }, { managerMap: { 7: 'Jane Doe' } })
    expect(wrapper.text()).toBe('Jane Doe')
  })

  it('renders --- when the manager is not resolved', () => {
    expect(mountCell('managerId', { managerId: 7 }).text()).toBe('---')
  })

  it('joins company names from companyMap', () => {
    const wrapper = mountCell(
      'companyId',
      { companyId: [1, 2] },
      { companyMap: { 1: 'Acme', 2: 'Globex' } }
    )
    expect(wrapper.text()).toBe('Acme, Globex')
  })

  it('renders --- for no company', () => {
    expect(mountCell('companyId', { companyId: [] }).text()).toBe('---')
  })

  it('renders VIP as yes/no', () => {
    expect(mountCell('vip', { vip: true }).text()).toBe('yes')
    expect(mountCell('vip', { vip: false }).text()).toBe('no')
  })

  it('renders --- for VIP when the API omits the field', () => {
    expect(mountCell('vip', {}).text()).toBe('---')
  })

  it('renders support levels as plain text', () => {
    const wrapper = mountCell(
      'usersupportLevel',
      { supportLevel: ['tier1', 'tier3'] },
      { type: 'technician' }
    )
    expect(wrapper.text()).toBe('tier 1, tier 3')
    expect(wrapper.findComponent({ name: 'FlotoSupportLevelPicker' }).exists()).toBe(false)
  })

  it('renders --- when the technician has no support level', () => {
    expect(mountCell('usersupportLevel', { supportLevel: [] }, { type: 'technician' }).text()).toBe(
      '---'
    )
  })

  it('renders technician group picker for technician type', () => {
    const wrapper = mountCell('usertechgroup', { groups: [3] }, { type: 'technician' })
    expect(wrapper.findComponent({ name: 'FlotoTechnicianGroupPicker' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoRequesterGroupPicker' }).exists()).toBe(false)
  })

  it('renders requester group picker for requester type', () => {
    const wrapper = mountCell('usertechgroup', { requesterGroupId: [4] })
    expect(wrapper.findComponent({ name: 'FlotoRequesterGroupPicker' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoTechnicianGroupPicker' }).exists()).toBe(false)
  })

  it.each(['technician', 'requester'])('renders plain --- for a %s with no groups', (type) => {
    const wrapper = mountCell('usertechgroup', { groups: [], requesterGroupId: [] }, { type })
    expect(wrapper.text()).toBe('---')
    expect(wrapper.findComponent({ name: 'FlotoTechnicianGroupPicker' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoRequesterGroupPicker' }).exists()).toBe(false)
  })

  it('delegates custom field columns to ListTableCustomFieldValue', () => {
    const column = { key: '101', fieldType: 'text' }
    const wrapper = mount(UserPickerCell, {
      props: { type: 'technician', column, item: { id: 1, 101: 'X1' } },
    })
    const cf = wrapper.findComponent({ name: 'ListTableCustomFieldValue' })
    expect(cf.exists()).toBe(true)
    expect(cf.props('moduleName')).toBe('technician')
    expect(cf.props('column')).toEqual(column)
  })

  it('renders department picker for departmentId', () => {
    const wrapper = mountCell('departmentId', { department: 5 })
    expect(wrapper.findComponent({ name: 'FlotoDepartmentPicker' }).exists()).toBe(true)
  })

  it('renders --- for locationId without a location', () => {
    const wrapper = mountCell('locationId', { location: 0 })
    expect(wrapper.findComponent({ name: 'FlotoLocationPicker' }).exists()).toBe(false)
    expect(wrapper.text()).toBe('---')
  })
})
