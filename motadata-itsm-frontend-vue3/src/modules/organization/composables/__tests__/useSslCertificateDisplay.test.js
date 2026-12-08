import { describe, it, expect, vi, beforeEach } from 'vitest'

// Override the global useI18n stub so interpolation params are observable.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key),
    tc: (key) => `tc(${key})`,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return { usePreferenceComputed: vi.fn(() => ({ theme: ref('light_theme') })) }
})

vi.mock('@/filters/datetime.js', () => ({
  default: vi.fn((value) => `dt(${value})`),
}))

// Keep the real `colors` token map so we assert the correct semantic token is chosen,
// but stub the style generator so its output is inspectable.
vi.mock('@/utils/color', async (importActual) => {
  const actual = await importActual()
  return {
    ...actual,
    getTagStyleFromColor: vi.fn((color, theme) => ({ color, theme })),
  }
})

import { colors, getTagStyleFromColor } from '@/utils/color'
import { usePreferenceComputed } from '@/state/preference/helpers'
import datetimeFilter from '@/filters/datetime.js'
import { useSslCertificateDisplay } from '../useSslCertificateDisplay'

describe('useSslCertificateDisplay', () => {
  beforeEach(() => vi.clearAllMocks())

  it('exposes the full display API', () => {
    const api = useSslCertificateDisplay()
    expect(Object.keys(api).sort()).toEqual(
      [
        'daysBandColor',
        'daysBandTagStyle',
        'expiryLabel',
        'formatDateTime',
        'serviceTypeLabel',
        'tagStyle',
      ].sort()
    )
  })

  describe('serviceTypeLabel', () => {
    it('labels web_server with its own key', () => {
      const { serviceTypeLabel } = useSslCertificateDisplay()
      expect(serviceTypeLabel('web_server')).toBe('tc(web_server)')
    })

    it('labels rdp with the dedicated rdp_server key, not a generic RDP string', () => {
      const { serviceTypeLabel } = useSslCertificateDisplay()
      expect(serviceTypeLabel('rdp')).toBe('tc(rdp_server)')
    })

    it('falls back to the rdp_server label for any unknown service type', () => {
      const { serviceTypeLabel } = useSslCertificateDisplay()
      expect(serviceTypeLabel('something_else')).toBe('tc(rdp_server)')
    })
  })

  describe('formatDateTime', () => {
    it('formats a real timestamp through the datetime filter', () => {
      const { formatDateTime } = useSslCertificateDisplay()
      expect(formatDateTime(1767225600000)).toBe('dt(1767225600000)')
      expect(datetimeFilter).toHaveBeenCalledWith(1767225600000)
    })

    it('renders a dash for 0 / null / undefined without calling the filter', () => {
      const { formatDateTime } = useSslCertificateDisplay()
      expect(formatDateTime(0)).toBe('-')
      expect(formatDateTime(null)).toBe('-')
      expect(formatDateTime(undefined)).toBe('-')
      expect(datetimeFilter).not.toHaveBeenCalled()
    })
  })

  describe('tagStyle', () => {
    it('passes the current theme through to the tag style generator', () => {
      const { tagStyle } = useSslCertificateDisplay()
      expect(tagStyle('#abc')).toEqual({ color: '#abc', theme: 'light_theme' })
      expect(getTagStyleFromColor).toHaveBeenCalledWith('#abc', 'light_theme')
    })

    it('reads the dark theme value when the preference store says so', () => {
      vi.mocked(usePreferenceComputed).mockImplementationOnce(() => ({
        theme: { value: 'dark_theme' },
      }))
      const { tagStyle } = useSslCertificateDisplay()
      expect(getTagStyleFromColor).not.toHaveBeenCalled()
      tagStyle('#abc')
      expect(getTagStyleFromColor).toHaveBeenCalledWith('#abc', 'dark_theme')
    })

    it('falls back to an empty object when the generator returns nothing', () => {
      vi.mocked(getTagStyleFromColor).mockReturnValueOnce(undefined)
      const { tagStyle } = useSslCertificateDisplay()
      expect(tagStyle('#abc')).toEqual({})
    })
  })

  describe('daysBandColor', () => {
    it('maps green to the success token', () => {
      expect(useSslCertificateDisplay().daysBandColor('green')).toBe(colors.success)
    })

    it('maps amber to the warning token', () => {
      expect(useSslCertificateDisplay().daysBandColor('amber')).toBe(colors.warning)
    })

    it('maps red to the error token', () => {
      expect(useSslCertificateDisplay().daysBandColor('red')).toBe(colors.error)
    })

    it('treats an unknown or null band as error rather than rendering unstyled', () => {
      const { daysBandColor } = useSslCertificateDisplay()
      expect(daysBandColor(null)).toBe(colors.error)
      expect(daysBandColor('unknown')).toBe(colors.error)
    })
  })

  describe('daysBandTagStyle', () => {
    it('composes daysBandColor with tagStyle', () => {
      const { daysBandTagStyle } = useSslCertificateDisplay()
      expect(daysBandTagStyle('green')).toEqual({ color: colors.success, theme: 'light_theme' })
    })
  })

  describe('expiryLabel', () => {
    it('renders nothing when daysRemaining is unknown, so no pill shows', () => {
      const { expiryLabel } = useSslCertificateDisplay()
      expect(expiryLabel(null)).toBe('')
      expect(expiryLabel(undefined)).toBe('')
    })

    it('uses the countdown key with a count param for a live certificate', () => {
      const { expiryLabel } = useSslCertificateDisplay()
      expect(expiryLabel(45)).toBe('expires_in_days_count:{"count":45}')
    })

    it('renders 0 days remaining as a countdown, not as expired', () => {
      const { expiryLabel } = useSslCertificateDisplay()
      expect(expiryLabel(0)).toBe('expires_in_days_count:{"count":0}')
    })

    it('uses the expired key with an absolute day count once past expiry', () => {
      const { expiryLabel } = useSslCertificateDisplay()
      expect(expiryLabel(-5)).toBe('expired_days_ago:{"days":5}')
    })

    it('never shows a negative number to the user', () => {
      const { expiryLabel } = useSslCertificateDisplay()
      expect(expiryLabel(-120)).not.toContain('-120')
      expect(expiryLabel(-120)).toBe('expired_days_ago:{"days":120}')
    })
  })
})
