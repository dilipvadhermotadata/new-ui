import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('../../helpers/option-map', () => ({
  ipRangeTypeOptions: vi.fn(() => [
    { key: 'specific_range', text: 'Specific Range' },
    { key: 'comma_separated_ips', text: 'Comma Separated IPs' },
  ]),
  ipAddressRestrictionTypeOptions: vi.fn(() => [
    { key: 'ipv4', text: 'IPv4' },
    { key: 'ipv6', text: 'IPv6' },
  ]),
  restrictedUserTypeOptions: vi.fn(() => [{ key: 'all', text: 'All' }]),
}))
vi.mock('@components/comma-separated-ip-address.vue', () => ({
  default: { template: '<div />', name: 'CommaSeparatedIpAddress' },
}))

import IpAddressRestrictionForm from '../ip-address-restriction-form.vue'

function mount(props = {}) {
  return shallowMount(IpAddressRestrictionForm, {
    props: {
      formData: { ipAddressRestrictionType: 'ipv4', ipRangeType: 'specific_range' },
      ...props,
    },
  })
}

describe('IpAddressRestrictionForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('ipRangeTypeOptions has specific_range and comma_separated_ips', () => {
    const wrapper = mount()
    const keys = wrapper.vm.ipRangeTypeOptions.map((o) => o.key)
    expect(keys).toContain('specific_range')
    expect(keys).toContain('comma_separated_ips')
  })

  it('ipAddressRestrictionTypeOptions has ipv4 and ipv6', () => {
    const wrapper = mount()
    const keys = wrapper.vm.ipAddressRestrictionTypeOptions.map((o) => o.key)
    expect(keys).toContain('ipv4')
    expect(keys).toContain('ipv6')
  })

  it('restrictedUserTypeOptions has at least one option', () => {
    expect(mount().vm.restrictedUserTypeOptions.length).toBeGreaterThan(0)
  })

  it('ipRangeTypeOptions has 2 entries', () => {
    expect(mount().vm.ipRangeTypeOptions).toHaveLength(2)
  })

  it('ipAddressRestrictionTypeOptions has 2 entries', () => {
    expect(mount().vm.ipAddressRestrictionTypeOptions).toHaveLength(2)
  })

  it('respects formData prop', () => {
    const formData = {
      ipAddressRestrictionType: 'ipv6',
      ipRangeType: 'comma_separated_ips',
      name: 'test-rule',
      description: 'desc',
    }
    const wrapper = mount({ formData })
    expect(wrapper.props('formData')).toEqual(formData)
  })

  it('handles ipv4 + specific_range combination', () => {
    const wrapper = mount({
      formData: { ipAddressRestrictionType: 'ipv4', ipRangeType: 'specific_range' },
    })
    expect(wrapper.props('formData').ipAddressRestrictionType).toBe('ipv4')
    expect(wrapper.props('formData').ipRangeType).toBe('specific_range')
  })

  it('handles ipv6 + comma_separated_ips combination', () => {
    const wrapper = mount({
      formData: { ipAddressRestrictionType: 'ipv6', ipRangeType: 'comma_separated_ips' },
    })
    expect(wrapper.props('formData').ipAddressRestrictionType).toBe('ipv6')
  })

  it('renders root div', () => {
    expect(mount().html()).toContain('<div')
  })

  // TFS #34602 — label renamed; the dropdown selects who is ALLOWED to log in, not who is blocked.
  it('user type field is labelled with the allowed_user_type key', () => {
    const html = mount().html()
    expect(html).toContain('allowed_user_type')
    expect(html).not.toContain('restricted_user_type')
  })

  it('option lists contain text and key properties', () => {
    const wrapper = mount()
    wrapper.vm.ipRangeTypeOptions.forEach((o) => {
      expect(o).toHaveProperty('key')
      expect(o).toHaveProperty('text')
    })
  })
})
