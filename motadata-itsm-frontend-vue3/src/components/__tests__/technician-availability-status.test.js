import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false }, user: { value: { id: 1 } } }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, params) => (key === 'session_details' ? `${params.browser} - ${params.ip}` : key),
    tc: (key) => key,
  }),
}))

vi.mock('@/filters/datetime', () => ({ default: vi.fn(() => 'formatted-date') }))

vi.mock('@utils/color', () => ({
  colors: { success: '#52c41a', 'neutral-light': '#d9d9d9' },
}))

import TechnicianAvailabilityStatus from '@components/technician-availability-status.vue'

// MTooltip uses #trigger named slot
const stubs = {
  MTooltip: {
    name: 'MTooltip',
    template: '<div><slot name="trigger" /><slot /></div>',
  },
}

describe('TechnicianAvailabilityStatus', () => {
  const defaultProps = {
    userName: 'John Doe',
    userId: 100,
    loggedInTechnicians: {},
    showInfo: true,
  }

  const wrap = (props = {}) =>
    mount(TechnicianAvailabilityStatus, {
      props: { ...defaultProps, ...props },
      global: { stubs },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('displays userName when showInfo is true', () => {
    expect(wrap().text()).toContain('John Doe')
  })

  it('does not display userName when showInfo is false', () => {
    expect(wrap({ showInfo: false }).text()).not.toContain('John Doe')
  })

  it('computes empty details when no matching sessions', () => {
    expect(wrap().vm.$.setupState.loggedInTechnicianDetails).toEqual([])
  })

  it('computes details for matching userId', () => {
    const sessions = [
      { browserName: 'Chrome', ipAddress: '192.168.1.1', date: 123 },
      { browserName: 'Firefox', ipAddress: '10.0.0.1', date: 456 },
    ]
    const details = wrap({ loggedInTechnicians: { 100: sessions } }).vm.$.setupState.loggedInTechnicianDetails
    expect(details).toHaveLength(2)
    expect(details[0].browserName).toBe('Chrome')
  })

  it('ignores sessions for other user ids', () => {
    const w = wrap({ loggedInTechnicians: { 200: [{ browserName: 'X', ipAddress: '1.1.1.1', date: 1 }] } })
    expect(w.vm.$.setupState.loggedInTechnicianDetails).toHaveLength(0)
  })

  it('shows logged_out text when no sessions', () => {
    expect(wrap().text()).toContain('logged_out')
  })

  it('handles empty sessions array', () => {
    expect(wrap({ loggedInTechnicians: { 100: [] } }).vm.$.setupState.loggedInTechnicianDetails).toHaveLength(0)
  })

  it('shows session details text when sessions exist', () => {
    const w = wrap({
      loggedInTechnicians: { 100: [{ browserName: 'Chrome', ipAddress: '127.0.0.1', date: 123 }] },
    })
    expect(w.text()).toContain('Chrome - 127.0.0.1')
  })
})
