/**
 * Test type: Component
 * Covers: license-info-tab.vue edit form — Location / Department / Vendor / Company (MSP-gated).
 * Assertions go through rendered stubs, not vm internals.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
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

vi.mock('../../license-info/license-info-item.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'LicenseInfoItem',
      emits: ['edit'],
      render() {
        return h('button', { class: 'open-edit', onClick: () => this.$emit('edit') })
      },
    },
  }
})

import { __enableMsp } from '@/state/msp-config'
import LicenseInfoTab from '../../license-info/license-info-tab.vue'
import { globalWith, resource, valueOf } from './org-field-stubs'

describe('LicenseInfoTab — org fields', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    __enableMsp.value = false
  })

  function openEditor(updateApi = vi.fn().mockResolvedValue({})) {
    const wrapper = mount(LicenseInfoTab, {
      props: { resource, updateApi, licenseType: { systemName: 'Single Machine' } },
      global: globalWith(),
    })
    return { wrapper, updateApi }
  }

  it('binds location, department and vendor from the resource in the edit form', async () => {
    const { wrapper } = openEditor()
    await wrapper.find('.open-edit').trigger('click')
    expect(valueOf(wrapper, 'location-picker')).toBe('7')
    expect(valueOf(wrapper, 'department-picker')).toBe('2')
    expect(valueOf(wrapper, 'vendor-picker')).toBe('5')
  })

  it('hides company when MSP is disabled', async () => {
    const { wrapper } = openEditor()
    await wrapper.find('.open-edit').trigger('click')
    expect(wrapper.find('.company-picker').exists()).toBe(false)
  })

  it('shows company when MSP is enabled', async () => {
    __enableMsp.value = true
    const { wrapper } = openEditor()
    await wrapper.find('.open-edit').trigger('click')
    expect(valueOf(wrapper, 'company-picker')).toBe('9')
  })

  it('sends the four org fields (and not unrelated keys) on update', async () => {
    const { wrapper, updateApi } = openEditor()
    await wrapper.find('.open-edit').trigger('click')
    await wrapper.find('.do-submit').trigger('click')
    await flushPromises()
    expect(updateApi).toHaveBeenCalledTimes(1)
    const payload = updateApi.mock.calls[0][0]
    expect(payload).toMatchObject({ locationId: 7, departmentId: 2, vendorId: 5, companyId: 9 })
    expect(payload).not.toHaveProperty('other')
  })

  it('restores org fields from the resource after cancel', async () => {
    const { wrapper } = openEditor()
    await wrapper.find('.open-edit').trigger('click')
    wrapper.findComponent({ name: 'VendorPicker' }).vm.$emit('update:modelValue', 99)
    await wrapper.vm.$nextTick()
    expect(valueOf(wrapper, 'vendor-picker')).toBe('99')

    const buttons = wrapper.findAll('.m-button')
    await buttons[buttons.length - 1].trigger('click')
    await wrapper.find('.open-edit').trigger('click')
    expect(valueOf(wrapper, 'vendor-picker')).toBe('5')
  })
})
