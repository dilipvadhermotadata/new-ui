import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { createI18n } from 'vue-i18n'

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    license: { value: {} },
    isTrialExpired: ref(true),
    isLicenseExpired: ref(false),
  }),
  useLicenseMethods: () => ({
    fetchLicense: vi.fn().mockResolvedValue({}),
    updateLicense: vi.fn(),
  }),
}))

// Real vue-i18n: its compiler treats "@" in a message as linked-message syntax,
// so the address must be passed as a param, not baked into a translation string.
const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en: { dynamic_value: '{value}', sales_phone: '123' } },
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: i18n.global.t, tc: i18n.global.t }),
}))

import FlotoLicenseChecker from '../_base-license-checker.vue'

describe('FlotoLicenseChecker sales email link', () => {
  it('renders the full sales email in mailto href and text', async () => {
    const wrapper = mount(FlotoLicenseChecker, { global: { plugins: [i18n] } })
    await flushPromises()
    const link = wrapper.find('a[href^="mailto:"]')
    expect(link.attributes('href')).toBe('mailto:sales@motadata.com')
    expect(link.text()).toBe('sales@motadata.com')
  })
})
