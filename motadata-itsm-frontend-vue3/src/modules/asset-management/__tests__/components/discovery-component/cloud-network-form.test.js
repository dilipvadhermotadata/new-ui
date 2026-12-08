import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { reactive, nextTick } from 'vue'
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
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: vi.fn(() => ({ enableMsp: { value: false } })),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ isSaasApplication: { value: false } })),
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
vi.mock('@/components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<span/>' },
}))

import CloudNetworkForm from '@/modules/asset-management/components/discovery-component/cloud-network-form.vue'

describe('CloudNetworkForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(CloudNetworkForm, {
      props: {
        formData: { name: '', cloudType: 'aws', credentialIds: [] },
        type: 'cloud_network',
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('credentialRenderCount defaults to 1', () => {
    expect(wrapper.vm.credentialRenderCount).toBe(1)
  })

  it('cloudTypeOptions has aws and azure', () => {
    const values = wrapper.vm.cloudTypeOptions.map((o) => o.value)
    expect(values).toContain('aws')
    expect(values).toContain('azure')
  })

  it('accepts private_cloud_network type', () => {
    const w = shallowMount(CloudNetworkForm, {
      props: {
        formData: { name: '', privateCloudType: 'nutanix' },
        type: 'private_cloud_network',
      },
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })

  it('type prop is reflected', () => {
    expect(wrapper.props('type')).toBe('cloud_network')
  })
})

describe('CloudNetworkForm - interactions', () => {
  const build = (formData, type, extra = {}) =>
    mount(CloudNetworkForm, {
      props: { formData, type, ...extra },
      global: { plugins: [createPinia()] },
    })

  const emitAll = (wrapper, value) => {
    for (const c of wrapper.findAllComponents('*')) {
      if (c.vm === wrapper.vm) continue
      c.vm.$emit('update:modelValue', value)
    }
  }

  it('private cloud model updates are written to formData', async () => {
    const formData = reactive({ cloudType: 'aws', privateCloudType: 'nutanix' })
    const wrapper = build(formData, 'private_cloud_network')
    emitAll(wrapper, 'v')
    await nextTick()
    for (const k of [
      'name',
      'timeout',
      'location',
      'department',
      'ipList',
      'description',
      'credentialIds',
      'pollerId',
      'proxyConfigId',
    ]) {
      expect(formData[k]).toBe('v')
    }
  })

  it('cloud_network model updates are written to formData', async () => {
    const formData = reactive({ cloudType: 'aws' })
    const wrapper = build(formData, 'cloud_network')
    emitAll(wrapper, 'v')
    await nextTick()
    expect(formData.cloudType).toBe('v')
    expect(formData.name).toBe('v')
  })

  it('changing the cloud type re-keys the credentials picker', async () => {
    const wrapper = build(reactive({ cloudType: 'aws' }), 'cloud_network')
    wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('change')
    await nextTick()
    expect(wrapper.vm.credentialRenderCount).toBe(2)
  })

  it('hides the proxy picker for azure', () => {
    const wrapper = build(reactive({ cloudType: 'azure' }), 'cloud_network')
    expect(wrapper.findComponent({ name: 'ProxyServerPicker' }).exists()).toBe(false)
  })

  it('passes the private cloud type as discovery type', () => {
    const wrapper = build(reactive({ privateCloudType: 'nutanix' }), 'private_cloud_network')
    expect(wrapper.findComponent({ name: 'CredentialsPicker' }).attributes('discovery-type')).toBe(
      'nutanix'
    )
  })

  it('shows the company picker only when msp is enabled', async () => {
    const { useMspConfigComputed } = await import('@/state/msp-config/helpers')
    useMspConfigComputed.mockReturnValueOnce({ enableMsp: { value: true } })
    const wrapper = build(reactive({}), 'private_cloud_network')
    expect(wrapper.findComponent({ name: 'CompanyPicker' }).exists()).toBe(true)
  })

  it('rtl positions the credential drawer on the left', async () => {
    const { useAuthComputed } = await import('@/state/auth/helpers')
    useAuthComputed.mockReturnValueOnce({ isRtl: { value: true } })
    const wrapper = build(reactive({ cloudType: 'aws' }), 'cloud_network')
    expect(wrapper.findComponent({ name: 'CredentialDrawer' }).attributes('style')).toContain(
      'left: 0'
    )
  })

  describe('handleCredentialCreated', () => {
    const setup = (credentialIds) => {
      const formData = reactive({ cloudType: 'aws', credentialIds })
      const wrapper = build(formData, 'cloud_network')
      return { formData, wrapper, drawer: wrapper.findComponent({ name: 'CredentialDrawer' }) }
    }

    it('appends a new credential', async () => {
      const { formData, wrapper, drawer } = setup([1])
      drawer.vm.$emit('refresh', { id: 2 })
      expect(formData.credentialIds).toEqual([1, 2])
      expect(wrapper.vm.credentialRenderCount).toBe(2)
    })

    it('does not duplicate an existing credential', () => {
      const { formData, drawer } = setup([1])
      drawer.vm.$emit('refresh', { id: 1 })
      expect(formData.credentialIds).toEqual([1])
    })

    it('ignores an empty credential', () => {
      const { formData, drawer } = setup([1])
      drawer.vm.$emit('refresh', null)
      expect(formData.credentialIds).toEqual([1])
    })

    it('creates the list when credentialIds is not an array', () => {
      const { formData, drawer } = setup(undefined)
      drawer.vm.$emit('refresh', { id: 9 })
      expect(formData.credentialIds).toEqual([9])
    })
  })
})
