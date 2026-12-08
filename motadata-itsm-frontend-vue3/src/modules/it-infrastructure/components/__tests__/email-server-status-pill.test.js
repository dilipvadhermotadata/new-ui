import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import EmailServerStatusPill from '../email-server-status-pill.vue'

describe('EmailServerStatusPill', () => {
  it('renders reachable status with green classes', () => {
    const wrapper = shallowMount(EmailServerStatusPill, {
      props: { status: 'reachable' },
    })
    const root = wrapper.find('span')
    expect(root.classes().join(' ')).toContain('text-secondary-green')
    expect(wrapper.text()).toBe('reachable')
  })

  it('renders unreachable status with red classes', () => {
    const wrapper = shallowMount(EmailServerStatusPill, {
      props: { status: 'unreachable' },
    })
    expect(wrapper.find('span').classes().join(' ')).toContain('text-secondary-red')
    expect(wrapper.text()).toBe('unreachable')
  })

  it('applies the id attribute when provided', () => {
    const wrapper = shallowMount(EmailServerStatusPill, {
      props: { status: 'reachable', id: 'pill-1' },
    })
    expect(wrapper.attributes('id')).toBe('pill-1')
  })

  it('status prop validator accepts only reachable and unreachable', () => {
    const validator = EmailServerStatusPill.props.status.validator
    expect(validator('reachable')).toBe(true)
    expect(validator('unreachable')).toBe(true)
    expect(validator('running')).toBe(false)
    expect(validator('')).toBe(false)
  })
})
