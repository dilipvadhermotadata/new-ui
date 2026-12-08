import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: {
    name: 'ServiceCatalogPicker',
    template: '<div />',
    props: ['modelValue', 'asInput', 'status', 'allowClear'],
  },
}))

import ConversionConfig from '../../../components/action-menu-items/conversion/conversion-config.vue'

describe('ConversionConfig', () => {
  const defaultProps = {
    value: {},
    conversionType: 'inc_to_sr',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(ConversionConfig, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows service catalog picker when conversionType is inc_to_sr', () => {
    const wrapper = mountComponent({ conversionType: 'inc_to_sr' })
    expect(wrapper.html()).toContain('service_request')
  })

  it('hides service catalog picker when conversionType is sr_to_inc', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_inc' })
    // The FlotoFormItem with id="service_request" should not be rendered
    const formItems = wrapper.findAll('.stub-FlotoFormItem')
    const serviceRequestItem = formItems.filter((w) => w.attributes('id') === 'service_request')
    expect(serviceRequestItem.length).toBe(0)
  })

  it('shows remove_previous_tasks checkbox only for inc_to_sr when serviceCatalogId set', () => {
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', value: { serviceCatalogId: 10 } })
    expect(wrapper.html()).toContain('remove_previous_tasks')
  })

  it('hides remove_previous_tasks checkbox for sr_to_inc', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_inc' })
    expect(wrapper.html()).not.toContain('remove_previous_tasks')
  })

  it('shows note for sr_to_inc conversion type', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_inc' })
    expect(wrapper.html()).toContain('remove_task_note_for_sr_to_inc')
  })

  it('hides note for inc_to_sr with serviceCatalogId set', () => {
    const wrapper = mountComponent({ conversionType: 'inc_to_sr', value: { serviceCatalogId: 10 } })
    expect(wrapper.html()).not.toContain('remove_task_note_for_sr_to_inc')
  })

  it('shows service catalog picker when conversionType is sr_to_sr', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_sr' })
    expect(wrapper.html()).toContain('service_request')
  })

  it('shows remove_previous_tasks checkbox for sr_to_sr when serviceCatalogId set', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_sr', value: { serviceCatalogId: 10 } })
    expect(wrapper.html()).toContain('remove_previous_tasks')
  })

  it('does not show change service note for sr_to_sr (note was removed from compact layout)', () => {
    const wrapper = mountComponent({ conversionType: 'sr_to_sr', value: { serviceCatalogId: 10 } })
    expect(wrapper.html()).not.toContain('remove_task_note_for_change_service')
  })

  it('emits update:value when formValue is set', async () => {
    const wrapper = mountComponent()
    wrapper.vm.formValue = { overwriteExistingData: true }
    await nextTick()
    expect(wrapper.emitted('update:value')).toBeTruthy()
    expect(wrapper.emitted('update:value')[0][0]).toEqual({ overwriteExistingData: true })
  })

  it('toggling remove_digital_signature_details checkbox updates formValue.removeDigitalSignatureDetails', async () => {
    const value = {}
    const wrapper = mountComponent({ conversionType: 'sr_to_inc', value })
    const formItems = wrapper.findAll('.stub-FlotoFormItem')
    const item = formItems.find((w) => w.attributes('id') === 'remove_digital_signature_details')
    expect(item).toBeTruthy()
    const checkbox = item.findComponent({ name: 'MCheckbox' })
    checkbox.vm.$emit('change', true)
    await nextTick()
    expect(value.removeDigitalSignatureDetails).toBe(true)
  })
})
