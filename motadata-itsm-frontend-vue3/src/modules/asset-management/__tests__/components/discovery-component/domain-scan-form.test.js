import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { reactive, nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ isSaasApplication: { value: false } })),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: vi.fn(() => ({ enableMsp: { value: false } })),
}))
vi.mock('@/components/comma-separated-ip-address.vue', () => ({
  default: { name: 'CommaSeparatedIpAddress', template: '<span/>' },
}))
vi.mock('@/components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<span/>' },
}))
vi.mock('@/components/data-picker/poller-config-picker.vue', () => ({
  default: { name: 'PollerConfigPicker', template: '<span/>' },
}))
vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<span/>' },
}))

import DomainScanForm from '@/modules/asset-management/components/discovery-component/domain-scan-form.vue'

describe('DomainScanForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(DomainScanForm, {
      props: {
        formData: {
          name: '',
          domainControllerName: '',
          domainName: '',
          departmentToggle: false,
          locationToggle: false,
          usedbyToggle: false,
        },
        resetForm: vi.fn(),
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    expect(wrapper.props('formData').name).toBe('')
  })

  it('emits change event via handleChange', () => {
    wrapper.vm.handleChange({ pollerId: 5 })
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('has resetForm prop function', () => {
    expect(typeof wrapper.props('resetForm')).toBe('function')
  })

  it('renders without throwing when formData has all toggle fields', () => {
    const w = shallowMount(DomainScanForm, {
      props: {
        formData: { departmentToggle: true, locationToggle: true, usedbyToggle: true },
        resetForm: vi.fn(),
      },
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })
})

describe('DomainScanForm bindings', () => {
  const build = (overrides = {}) => {
    const formData = reactive({
      name: '',
      locationToggle: true,
      departmentToggle: true,
      usedbyToggle: true,
      ...overrides,
    })
    const resetForm = vi.fn()
    const wrapper = mount(DomainScanForm, {
      props: { formData, resetForm },
      global: { plugins: [createPinia()] },
    })
    return { wrapper, formData, resetForm }
  }

  it('writes every bound control back to formData', async () => {
    const { wrapper, formData } = build()
    wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .forEach((c) => c.vm.$emit('update:modelValue', 'v'))
    wrapper
      .findAllComponents({ name: 'MSwitch' })
      .forEach((c) => c.vm.$emit('update:modelValue', true))
    for (const name of [
      'PasswordInput',
      'CommaSeparatedIpAddress',
      'PollerConfigPicker',
      'CompanyPicker',
    ]) {
      wrapper.findComponent({ name }).vm.$emit('update:modelValue', 'x')
    }
    await nextTick()
    expect(formData.name).toBe('v')
    expect(formData.ou).toBe('v')
    expect(formData.userName).toBe('v')
    expect(formData.locationFieldAD).toBe('v')
    expect(formData.departmentFieldAD).toBe('v')
    expect(formData.usedByFieldAD).toBe('v')
    expect(formData.description).toBe('v')
    expect(formData.createlocation).toBe(true)
    expect(formData.createdepartment).toBe(true)
    expect(formData.createusedby).toBe(true)
    expect(formData.password).toBe('x')
    expect(formData.excludeIpListInScan).toBe('x')
    expect(formData.companyId).toBe('x')
  })

  it('renders pickers and writes them when toggles are off', async () => {
    const { wrapper, formData } = build({
      locationToggle: false,
      departmentToggle: false,
      usedbyToggle: false,
    })
    for (const name of ['FlotoLocationPicker', 'FlotoDepartmentPicker', 'FlotoRequesterPicker']) {
      wrapper.findComponent({ name }).vm.$emit('update:modelValue', 7)
    }
    await nextTick()
    expect(formData.location).toBe(7)
    expect(formData.department).toBe(7)
    expect(formData.usedBy).toBe(7)
  })

  it('emits change when the poller picker changes', () => {
    const { wrapper } = build()
    wrapper.findComponent({ name: 'PollerConfigPicker' }).vm.$emit('change', 4)
    expect(wrapper.emitted('change')[0]).toEqual([{ pollerId: 4 }])
  })

  it.each([
    ['locationToggle', { createlocation: false, locationFieldAD: '' }],
    ['departmentToggle', { createdepartment: false, departmentFieldAD: '' }],
    ['usedbyToggle', { createusedby: false, usedByFieldAD: '' }],
  ])('resets dependent fields when %s turns off', async (key, expected) => {
    const { formData, resetForm } = build()
    formData[key] = false
    await nextTick()
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining(expected))
  })

  it('does not reset when a toggle turns on', async () => {
    const { formData, resetForm } = build({ locationToggle: false })
    resetForm.mockClear()
    formData.locationToggle = true
    await nextTick()
    expect(resetForm).not.toHaveBeenCalled()
  })
})
