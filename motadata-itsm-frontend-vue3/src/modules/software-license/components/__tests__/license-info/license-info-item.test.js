/**
 * Test type: Component
 * Covers: components/license-info/license-info-item.vue — read-only display
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/components/data-picker/currency-picker.vue', () => ({
  default: { name: 'CurrencyPicker', template: '<div />' },
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: vi.fn(() => ({
    formatCurrency: vi.fn((v, c) => `${c || ''}${v}`),
  })),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => (v ? `formatted_${v}` : '---')),
}))

import LicenseInfoItem from '../../license-info/license-info-item.vue'

describe('LicenseInfoItem', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const baseLicense = {
    purchaseDate: 100,
    expiryDate: 200,
    cost: 500,
    currencyId: 1,
    purchaseCount: 5,
    version: '1.0',
    licenseKeys: ['KEY-A', 'KEY-B'],
  }

  function createWrapper(props = {}) {
    return mount(LicenseInfoItem, {
      props: { licenseInfo: baseLicense, ...props },
    })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('renders edit link when allowEdit and not disabled', () => {
    const wrapper = createWrapper({ allowEdit: true, disabled: false })
    expect(wrapper.find('a.text-neutral').exists()).toBe(true)
  })

  it('hides edit link when disabled', () => {
    const wrapper = createWrapper({ disabled: true })
    expect(wrapper.find('a.text-neutral').exists()).toBe(false)
  })

  it('emits edit with licenseInfo when edit clicked', async () => {
    const wrapper = createWrapper()
    await wrapper.find('a.text-neutral').trigger('click')
    expect(wrapper.emitted('edit')).toBeTruthy()
    expect(wrapper.emitted('edit')[0][0]).toEqual(baseLicense)
  })

  it('renders comma-separated licenseKeys', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('KEY-A, KEY-B')
  })

  it('renders --- when licenseKeys is empty', () => {
    const wrapper = createWrapper({ licenseInfo: { ...baseLicense, licenseKeys: [] } })
    expect(wrapper.text()).toContain('---')
  })

  it('renders --- when version is empty', () => {
    const wrapper = createWrapper({ licenseInfo: { ...baseLicense, version: '' } })
    expect(wrapper.text()).toContain('---')
  })

  it('hides purchaseCount column when hidePurchaseCount=true', () => {
    const wrapper = createWrapper({ hidePurchaseCount: true })
    expect(wrapper.text()).not.toContain('purchase_count')
  })

  it('renders --- for missing purchaseDate', () => {
    const wrapper = createWrapper({ licenseInfo: { ...baseLicense, purchaseDate: null } })
    expect(wrapper.text()).toContain('---')
  })

  // The V2 Overview: prototype grid on the tinted panel, no inline pencil.
  it('flat mode lays the fields out on the shared label/value grid without an edit link', () => {
    const wrapper = createWrapper({ flat: true, allowEdit: true })
    expect(wrapper.find('.grid').exists()).toBe(true)
    // 6 license fields + location, department, vendor (MSP off)
    expect(wrapper.findAll('.detail-label')).toHaveLength(9)
    const values = wrapper
      .findAll('.detail-value')
      .slice(0, 6)
      .map((v) => v.text())
    expect(values).toEqual(['formatted_100', 'formatted_200', '1500', '5', '1.0', 'KEY-A, KEY-B'])
    expect(wrapper.find('a').exists()).toBe(false)
  })

  it('flat mode drops purchase count when hidden and dashes empty values', () => {
    const wrapper = createWrapper({
      flat: true,
      hidePurchaseCount: true,
      licenseInfo: { ...baseLicense, version: '', licenseKeys: [] },
    })
    expect(wrapper.findAll('.detail-label')).toHaveLength(8)
    expect(
      wrapper
        .findAll('.detail-value')
        .slice(3, 5)
        .map((v) => v.text())
    ).toEqual(['---', '---'])
  })
})
