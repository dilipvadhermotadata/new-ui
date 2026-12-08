import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import EmailServerErrorBanner from '../email-server-error-banner.vue'

describe('EmailServerErrorBanner', () => {
  it('renders the provided message', () => {
    const wrapper = shallowMount(EmailServerErrorBanner, {
      props: { message: 'AUTH-001 | SMTP rejected credentials' },
    })
    expect(wrapper.text()).toContain('AUTH-001 | SMTP rejected credentials')
  })

  it('defaults message to empty string', () => {
    const wrapper = shallowMount(EmailServerErrorBanner)
    expect(wrapper.text()).toBe('')
  })

  it('renders the error code prefix when provided', () => {
    const wrapper = shallowMount(EmailServerErrorBanner, {
      props: { errorCode: 'AUTH-001', message: 'rejected' },
    })
    expect(wrapper.text()).toContain('AUTH-001:')
  })

  it('does not render the error code prefix when absent', () => {
    const wrapper = shallowMount(EmailServerErrorBanner, {
      props: { message: 'rejected' },
    })
    expect(wrapper.text()).not.toContain(':')
  })

  it('hides the view-details link by default', () => {
    const wrapper = shallowMount(EmailServerErrorBanner, {
      props: { message: 'rejected' },
    })
    expect(wrapper.find('a').exists()).toBe(false)
  })

  it('shows the view-details link when showViewDetails is true', () => {
    const wrapper = shallowMount(EmailServerErrorBanner, {
      props: { message: 'rejected', showViewDetails: true },
    })
    const link = wrapper.find('a')
    expect(link.exists()).toBe(true)
    expect(link.text()).toContain('view_error_details')
  })

  it('emits view-details when the link is clicked', async () => {
    const wrapper = shallowMount(EmailServerErrorBanner, {
      props: { message: 'rejected', showViewDetails: true },
    })
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('view-details')).toBeTruthy()
    expect(wrapper.emitted('view-details')).toHaveLength(1)
  })
})
