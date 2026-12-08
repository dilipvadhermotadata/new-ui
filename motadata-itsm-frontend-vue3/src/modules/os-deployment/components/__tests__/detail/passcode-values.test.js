/**
 * Test type: Component
 * Covers: modules/os-deployment/components/detail/sidebar-v2/passcode-expiry-value.vue
 *         and passcode-value.vue (the legacy passcode-section, one row each)
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${p.time}` : k) }),
}))

import PasscodeExpiryValue from '@/modules/os-deployment/components/detail/sidebar-v2/passcode-expiry-value.vue'
import PasscodeValue from '@/modules/os-deployment/components/detail/sidebar-v2/passcode-value.vue'

describe('OsDeploymentPasscodeExpiryValue', () => {
  afterEach(() => vi.restoreAllMocks())

  const mountExpiry = (props = {}) =>
    mount(PasscodeExpiryValue, {
      props: { startTime: 0, expiryTime: 0, expiryDate: null, ...props },
    })

  it('reads "never" for a passcode with no expiry', () => {
    expect(mountExpiry().text()).toBe('never')
  })

  it('shows the expiry date and the time left', () => {
    const w = mountExpiry({ expiryDate: 'Oct 30', remaining: '2 days' })
    expect(w.text()).toContain('Oct 30')
    expect(w.text()).toContain('expired_in:2 days')
    expect(w.find('.text-secondary-green').exists()).toBe(true)
  })

  it('turns red and full once expired', () => {
    const w = mountExpiry({ expiryDate: 'Oct 1', startTime: 1, expiryTime: 2, isExpired: true })
    expect(w.text()).toContain('expired')
    expect(w.find('.bg-secondary-red').attributes('style')).toContain('width: 100%')
  })

  it('fills the bar by the elapsed share of the window', () => {
    const now = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(now)
    const w = mountExpiry({ expiryDate: 'x', startTime: now - 1000, expiryTime: now + 1000 })
    expect(w.vm.$.setupState.progressPercent).toBe(50)
  })

  it('keeps the bar at 0 for a missing or inverted window, and caps it at 100', () => {
    expect(mountExpiry({ expiryDate: 'x' }).vm.$.setupState.progressPercent).toBe(0)
    expect(
      mountExpiry({ expiryDate: 'x', startTime: 200, expiryTime: 100 }).vm.$.setupState
        .progressPercent
    ).toBe(0)
    expect(
      mountExpiry({ expiryDate: 'x', startTime: 1000, expiryTime: 2000 }).vm.$.setupState
        .progressPercent
    ).toBe(100)
  })
})

describe('OsDeploymentPasscodeValue', () => {
  const stubs = {
    MInput: {
      name: 'MInput',
      props: { modelValue: { type: String, default: '' }, type: { type: String, default: 'text' } },
      template: '<div class="inp"><slot name="suffix" /></div>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
  }
  const mountValue = (passcode = 'SECRET') =>
    mount(PasscodeValue, { props: { passcode }, global: { stubs } })

  it('masks the passcode until the eye is clicked', async () => {
    const w = mountValue()
    const input = () => w.findComponent({ name: 'MInput' })
    expect(input().props('type')).toBe('password')
    expect(input().props('modelValue')).toBe('SECRET')
    expect(w.findComponent({ name: 'MIcon' }).props('name')).toBe('eye')

    await w.findComponent({ name: 'MIcon' }).trigger('click')
    expect(input().props('type')).toBe('text')
    expect(w.findComponent({ name: 'MIcon' }).props('name')).toBe('eye-slash')

    await w.findComponent({ name: 'MIcon' }).trigger('click')
    expect(input().props('type')).toBe('password')
  })

  it('shows a dash when there is no passcode to reveal', () => {
    expect(mountValue('').findComponent({ name: 'MInput' }).props('modelValue')).toBe('---')
  })
})
