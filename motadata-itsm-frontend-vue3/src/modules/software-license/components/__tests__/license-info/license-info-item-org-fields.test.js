/**
 * Test type: Component
 * Covers: license-info-item.vue read view — Location / Department / Vendor / Company (MSP-gated).
 * Assertions go through rendered stubs, not vm internals.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/msp-config', async () => {
  const { ref } = await import('vue')
  const enableMsp = ref(false)
  return { __enableMsp: enableMsp, useMspConfigComputed: () => ({ enableMsp }) }
})

vi.mock('@/components/data-picker/currency-picker.vue', () => ({
  default: { name: 'CurrencyPicker', render: () => null },
}))

vi.mock('@/components/data-picker/vendor-picker.vue', async () => ({
  default: await (async () => {
    const { h } = await import('vue')
    return {
      name: 'VendorPicker',
      props: ['modelValue'],
      render() {
        return h('div', { class: 'vendor-picker', 'data-value': this.modelValue })
      },
    }
  })(),
}))

vi.mock('@/components/data-picker/company-picker.vue', async () => ({
  default: await (async () => {
    const { h } = await import('vue')
    return {
      name: 'CompanyPicker',
      props: ['modelValue'],
      render() {
        return h('div', { class: 'company-picker', 'data-value': this.modelValue })
      },
    }
  })(),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: vi.fn(() => ({ formatCurrency: vi.fn((v) => `${v}`) })),
}))

vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => `formatted_${v}`) }))

import { __enableMsp } from '@/state/msp-config'
import LicenseInfoItem from '../../license-info/license-info-item.vue'
import { globalWith, resource, valueOf } from './org-field-stubs'

describe('LicenseInfoItem — org fields', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    __enableMsp.value = false
  })

  const mountItem = () =>
    mount(LicenseInfoItem, { props: { licenseInfo: resource }, global: globalWith() })

  it('renders location, department and vendor values', () => {
    const wrapper = mountItem()
    expect(valueOf(wrapper, 'location-picker')).toBe('7')
    expect(valueOf(wrapper, 'department-picker')).toBe('2')
    expect(valueOf(wrapper, 'vendor-picker')).toBe('5')
  })

  it('hides company when MSP is disabled', () => {
    expect(mountItem().find('.company-picker').exists()).toBe(false)
  })

  it('shows company when MSP is enabled', () => {
    __enableMsp.value = true
    expect(valueOf(mountItem(), 'company-picker')).toBe('9')
  })
})
