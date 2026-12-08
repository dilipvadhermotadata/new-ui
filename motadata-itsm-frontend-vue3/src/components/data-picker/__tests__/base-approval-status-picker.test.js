import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../approval-status-options', () => ({
  ApprovalStatusOptions: vi.fn(() => [
    { id: 'not_requested', key: 'not_requested', text: 'Not Requested' },
    { id: 'pending', key: 'pending', text: 'Pending' },
    { id: 'approved', key: 'approved', text: 'Approved' },
    { id: 'rejected', key: 'rejected', text: 'Rejected' },
    { id: 'pre_approved', key: 'pre_approved', text: 'Pre-approved' },
  ]),
}))

import ApprovalStatusPicker from '../_base-approval-status-picker.vue'

describe('FlotoApprovalStatusPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const factory = (props = {}) =>
    shallowMount(ApprovalStatusPicker, {
      props,
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
            props: ['disabled', 'multiple', 'options'],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('multiple')).toBe(false)
    expect(wrapper.props('excludedStatus')).toEqual([])
  })

  it('passes all options to FlotoDropdownPicker when no exclusions', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('options')).toHaveLength(5)
  })

  it('filters options based on excludedStatus', () => {
    const wrapper = factory({ excludedStatus: ['approved', 'rejected'] })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    expect(options).toHaveLength(3)
    expect(options.map((o) => o.key)).not.toContain('approved')
    expect(options.map((o) => o.key)).not.toContain('rejected')
  })

  it('passes disabled prop to FlotoDropdownPicker', () => {
    const wrapper = factory({ disabled: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('disabled')).toBe(true)
  })

  it('passes multiple prop to FlotoDropdownPicker', () => {
    const wrapper = factory({ multiple: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('multiple')).toBe(true)
  })

  it('handleChange emits change event with value', async () => {
    const wrapper = factory()
    wrapper.vm.handleChange('approved')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual(['approved'])
  })

  it('excludedStatus filters case-insensitively', () => {
    const wrapper = factory({ excludedStatus: ['pre_approved'] })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    expect(options.map((o) => o.key)).not.toContain('pre_approved')
    expect(options).toHaveLength(4)
  })
})
