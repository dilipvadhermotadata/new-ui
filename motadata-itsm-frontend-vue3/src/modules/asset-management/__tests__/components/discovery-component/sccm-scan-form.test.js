import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { reactive, ref } from 'vue'
import { useLicenseComputed } from '@/state/license/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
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
vi.mock('@/components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<span/>',
  },
}))
vi.mock('@/components/data-picker/poller-config-picker.vue', () => ({
  default: {
    name: 'PollerConfigPicker',
    props: ['modelValue'],
    emits: ['update:modelValue', 'change'],
    template: '<span/>',
  },
}))
vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: {
    name: 'CompanyPicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<span/>',
  },
}))

import SccmScanForm from '@/modules/asset-management/components/discovery-component/sccm-scan-form.vue'

describe('SccmScanForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(SccmScanForm, {
      props: {
        formData: { name: '', authenticationType: 'wmi' },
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

  it('has authenticationTypeOptions', () => {
    expect(wrapper.vm.authenticationTypeOptions.length).toBeGreaterThan(0)
  })
})

describe('SccmScanForm interactions', () => {
  const mountForm = (data = {}, { saas = false, msp = false } = {}) => {
    useLicenseComputed.mockReturnValue({ isSaasApplication: ref(saas) })
    useMspConfigComputed.mockReturnValue({ enableMsp: ref(msp) })
    const formData = reactive({ name: '', authenticationType: 'windows_authentication', ...data })
    const w = mount(SccmScanForm, { props: { formData }, global: { plugins: [createPinia()] } })
    return { w, formData }
  }
  const item = (w, id) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('writes every text field v-model back into formData', () => {
    const { w, formData } = mountForm()
    const map = {
      'name-input': 'name',
      'authentication-type-radio': 'authenticationType',
      'user-name-input': 'userName',
      'db-name-input': 'dbName',
      'port-input': 'port',
      'host-name-input': 'hostName',
      'domain-name-input': 'domainName',
      'description-input': 'description',
      'poller-ids-picker': 'pollerId',
    }
    Object.entries(map).forEach(([id, key]) => {
      item(w, id).vm.$emit('update:modelValue', `v-${key}`)
      expect(formData[key]).toBe(`v-${key}`)
    })
  })

  it('writes radio, password, location, department and poller picker values', () => {
    const { w, formData } = mountForm()
    w.findComponent({ name: 'MRadioGroup' }).vm.$emit(
      'update:modelValue',
      'sql_server_authentication'
    )
    w.findComponent({ name: 'PasswordInput' }).vm.$emit('update:modelValue', 'secret')
    w.findComponent({ name: 'FlotoLocationPicker' }).vm.$emit('update:modelValue', 3)
    w.findComponent({ name: 'FlotoDepartmentPicker' }).vm.$emit('update:modelValue', 4)
    w.findComponent({ name: 'PollerConfigPicker' }).vm.$emit('update:modelValue', 5)
    expect(formData).toMatchObject({
      authenticationType: 'sql_server_authentication',
      password: 'secret',
      location: 3,
      department: 4,
      pollerId: 5,
    })
  })

  it('emits change with the poller when the poller picker changes', () => {
    const { w } = mountForm()
    w.findComponent({ name: 'PollerConfigPicker' }).vm.$emit('change', 9)
    expect(w.emitted('change')[0][0]).toEqual({ pollerId: 9 })
  })

  it('requires the domain only for windows authentication', async () => {
    const { w, formData } = mountForm()
    expect(item(w, 'domain-name-input').attributes('disabled')).toBe('false')
    expect(w.vm.sccmScanRules).toEqual({ required: true })
    formData.authenticationType = 'sql_server_authentication'
    await w.vm.$nextTick()
    expect(w.vm.sccmScanRules).toEqual({ required: false })
    expect(item(w, 'domain-name-input').attributes('disabled')).toBe('true')
  })

  it('locks the authentication type of an existing scan', () => {
    expect(
      mountForm({ id: 1 }).w.findComponent({ name: 'MRadioGroup' }).attributes('disabled')
    ).toBe('true')
    expect(mountForm().w.findComponent({ name: 'MRadioGroup' }).attributes('disabled')).toBe(
      'false'
    )
  })

  it('shows the company picker only with MSP and binds it', () => {
    expect(mountForm().w.findComponent({ name: 'CompanyPicker' }).exists()).toBe(false)
    const { w, formData } = mountForm({}, { msp: true })
    w.findComponent({ name: 'CompanyPicker' }).vm.$emit('update:modelValue', 12)
    expect(formData.companyId).toBe(12)
  })

  it('makes the poller required on SaaS', () => {
    expect(item(mountForm().w, 'poller-ids-picker').vm.$attrs.rules).toEqual({
      required: false,
      nonzero: false,
    })
    const { w } = mountForm({}, { saas: true })
    expect(item(w, 'poller-ids-picker').vm.$attrs.rules).toEqual({ required: true, nonzero: true })
  })
})
