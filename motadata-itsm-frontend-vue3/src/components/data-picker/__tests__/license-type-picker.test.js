import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockLicense = vi.hoisted(() => ({ userLicenseType: { value: null } }))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => mockLicense,
}))

import LicenseTypePicker from '@components/data-picker/license-type-picker.vue'

describe('LicenseTypePicker', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockLicense.userLicenseType.value = null
  })

  const wrap = (props = {}) => mount(LicenseTypePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has 2 license type options', () => {
    const options = wrap().vm.$.setupState.options
    expect(options).toHaveLength(2)
    expect(options.map((o) => o.key)).toEqual(['named_user', 'concurrent_user'])
  })

  it('is not disabled when license type is null', () => {
    expect(wrap().vm.$.setupState.isDisabled).toBe(false)
  })

  it.each(['named', 'concurrent'])('is disabled on a %s-only license', (licenseType) => {
    mockLicense.userLicenseType.value = licenseType
    expect(wrap().vm.$.setupState.isDisabled).toBe(true)
  })

  it('stays enabled on a single-type license when lockToLicense is false', () => {
    mockLicense.userLicenseType.value = 'named'
    expect(wrap({ lockToLicense: false }).vm.$.setupState.isDisabled).toBe(false)
  })

  it('renders with a modelValue', () => {
    const w = wrap({ modelValue: 'named_user' })
    expect(w.exists()).toBe(true)
  })
})
