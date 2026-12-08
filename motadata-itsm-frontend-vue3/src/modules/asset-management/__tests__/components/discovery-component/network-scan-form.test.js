import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { reactive, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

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
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ isSaasApplication: { value: false } })),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: vi.fn(() => ({ enableMsp: { value: false } })),
}))
vi.mock('@/components/data-picker/credentials-picker.vue', () => ({
  default: { name: 'CredentialsPicker', template: '<span/>' },
}))
vi.mock('@/components/item-creation-forms/credential-drawer.vue', () => ({
  default: { name: 'CredentialDrawer', template: '<span/>' },
}))
vi.mock('@/components/comma-separated-ip-address.vue', () => ({
  default: { name: 'CommaSeparatedIpAddress', template: '<span/>' },
}))
vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<span/>' },
}))
vi.mock('@/components/data-picker/poller-config-picker.vue', () => ({
  default: { name: 'PollerConfigPicker', template: '<span/>' },
}))
vi.mock('@/components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<span/>' },
}))

import NetworkScanForm from '@/modules/asset-management/components/discovery-component/network-scan-form.vue'

describe('NetworkScanForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(NetworkScanForm, {
      props: {
        formData: { name: '', ipRangeType: 'entire_network', authPreference: 'wmi' },
        resetForm: vi.fn(),
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    expect(wrapper.props('formData').ipRangeType).toBe('entire_network')
  })

  it('ipRangeTypeOptions has entries', () => {
    expect(wrapper.vm.ipRangeTypeOptions.length).toBeGreaterThan(0)
  })

  it('credentialRenderCount defaults to 1', () => {
    expect(wrapper.vm.credentialRenderCount).toBe(1)
  })
})

describe('NetworkScanForm - interactions', () => {
  const build = (formData, extra = {}) =>
    mount(NetworkScanForm, {
      props: { formData, resetForm: vi.fn(), ...extra },
      global: { plugins: [createPinia()] },
    })

  const emitAll = (wrapper, value) => {
    for (const c of wrapper.findAllComponents('*')) {
      if (c.vm === wrapper.vm) continue
      c.vm.$emit('update:modelValue', value)
    }
  }

  it('v-model updates on the specific_range inputs write to formData', async () => {
    const formData = reactive({
      ipRangeType: 'specific_range',
      authPreference: 'credential_less',
      hostResolutionType: 'dhcp',
    })
    const wrapper = build(formData)
    emitAll(wrapper, 'v')
    await nextTick()
    expect(formData.name).toBe('v')
    expect(formData.ipRangeStart).toBe('v')
    expect(formData.ipRangeEnd).toBe('v')
    expect(formData.excludeIpListInScan).toBe('v')
    expect(formData.description).toBe('v')
  })

  it('shows the dns note for dhcp host resolution', () => {
    const wrapper = build(reactive({ ipRangeType: 'entire_network', hostResolutionType: 'dhcp' }))
    expect(wrapper.text()).toContain('dns_configuration_required_note')
  })

  it('shows the comma separated ip list only for comma_separated_ips', async () => {
    const formData = reactive({ ipRangeType: 'comma_separated_ips', authPreference: 'x' })
    const wrapper = build(formData)
    expect(wrapper.find('#exclude-ip-list-in-scan-input').exists()).toBe(false)
    emitAll(wrapper, 'a,b')
    await nextTick()
    expect(formData.ipList).toBe('a,b')
  })

  it('renders the company picker when msp is enabled', async () => {
    const { useMspConfigComputed } = await import('@/state/msp-config/helpers')
    useMspConfigComputed.mockReturnValueOnce({ enableMsp: { value: true } })
    const formData = reactive({ ipRangeType: 'entire_network', authPreference: 'x' })
    const wrapper = build(formData)
    expect(wrapper.findComponent({ name: 'CompanyPicker' }).exists()).toBe(true)
  })

  it('credential-based mode shows pickers and positions the drawer by rtl', async () => {
    const { useAuthComputed } = await import('@/state/auth/helpers')
    useAuthComputed.mockReturnValueOnce({ isRtl: { value: true } })
    const formData = reactive({ ipRangeType: 'entire_network', authPreference: 'credential_based' })
    const wrapper = build(formData)
    const drawer = wrapper.findComponent({ name: 'CredentialDrawer' })
    expect(drawer.exists()).toBe(true)
    expect(drawer.attributes('style')).toContain('left: 0')
  })

  it('poller change is re-emitted as change', async () => {
    const formData = reactive({ ipRangeType: 'entire_network', authPreference: 'credential_less' })
    const wrapper = build(formData)
    wrapper.findComponent({ name: 'PollerConfigPicker' }).vm.$emit('change', 5)
    expect(wrapper.emitted('change')[0]).toEqual([{ pollerId: 5 }])
  })

  it('changing authPreference resets credentialIds and pollerId', async () => {
    const resetForm = vi.fn()
    const formData = reactive({ ipRangeType: 'entire_network', authPreference: 'a', pollerId: 3 })
    build(formData, { resetForm })
    formData.authPreference = 'b'
    await nextTick()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ authPreference: 'b', credentialIds: [], pollerId: null })
    )
  })

  describe('handleCredentialCreated', () => {
    const setup = (credentialIds) => {
      const formData = reactive({
        ipRangeType: 'entire_network',
        authPreference: 'credential_based',
        credentialIds,
      })
      const wrapper = build(formData)
      return { formData, wrapper, drawer: wrapper.findComponent({ name: 'CredentialDrawer' }) }
    }

    it('appends a new credential and bumps the picker key', async () => {
      const { formData, wrapper, drawer } = setup([1])
      drawer.vm.$emit('refresh', { id: 2 })
      await nextTick()
      expect(formData.credentialIds).toEqual([1, 2])
      expect(wrapper.vm.credentialRenderCount).toBe(2)
    })

    it('does not duplicate an existing credential', () => {
      const { formData, drawer } = setup([1])
      drawer.vm.$emit('refresh', { id: 1 })
      expect(formData.credentialIds).toEqual([1])
    })

    it('ignores an empty credential but still bumps the key', () => {
      const { formData, wrapper, drawer } = setup([1])
      drawer.vm.$emit('refresh', null)
      expect(formData.credentialIds).toEqual([1])
      expect(wrapper.vm.credentialRenderCount).toBe(2)
    })

    it('starts a list when credentialIds is not an array', () => {
      const { formData, drawer } = setup(undefined)
      drawer.vm.$emit('refresh', { id: 9 })
      expect(formData.credentialIds).toEqual([9])
    })
  })
})
