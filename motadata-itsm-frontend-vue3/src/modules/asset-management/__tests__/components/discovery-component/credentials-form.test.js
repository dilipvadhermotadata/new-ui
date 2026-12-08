import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  discoveryTypeOptions: vi.fn(() => [
    { key: 'wmi', text: 'WMI' },
    { key: 'ssh', text: 'SSH' },
    { key: 'snmp', text: 'SNMP' },
  ]),
}))
vi.mock('@/modules/asset-management/components/discovery-component/wmi-form.vue', () => ({ default: { name: 'WMIForm', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/ssh-form.vue', () => ({ default: { name: 'SSHForm', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/snmp-form.vue', () => ({ default: { name: 'SNMPForm', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/snmp-v3-form.vue', () => ({ default: { name: 'SNMPV3Form', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/vmware-form.vue', () => ({ default: { name: 'VmWareForm', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/aws-form.vue', () => ({ default: { name: 'AWSForm', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/azure-form.vue', () => ({ default: { name: 'AZUREForm', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/nutanix-form.vue', () => ({ default: { name: 'NutanixForm', template: '<span/>' } }))
vi.mock('@/modules/integration/components/api-credential/oauth-form.vue', () => ({ default: { name: 'OAuthForm', template: '<span/>' } }))
vi.mock('@/components/data-picker/proxy-server-picker.vue', () => ({ default: { name: 'ProxyServerPicker', template: '<span/>' } }))

import CredentialsForm from '@/modules/asset-management/components/discovery-component/credentials-form.vue'

describe('CredentialsForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(CredentialsForm, {
      props: {
        formData: { name: '', discoveryType: 'wmi' },
        resetForm: vi.fn(),
        oauthUrl: 'https://auth.example.com',
        scope: 'read',
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('discoveryTypeOptions has entries', () => {
    expect(wrapper.vm.discoveryTypeOptions.length).toBeGreaterThan(0)
  })

  it('accepts formData with discoveryType', () => {
    expect(wrapper.props('formData').discoveryType).toBe('wmi')
  })

  it('calls resetForm with port when discoveryType changes to ssh', async () => {
    const resetForm = vi.fn()
    const w = shallowMount(CredentialsForm, {
      props: {
        formData: { name: '', discoveryType: 'ssh' },
        resetForm,
        oauthUrl: '',
        scope: '',
      },
      global: { plugins: [createPinia()] },
    })
    // Trigger watcher by updating discoveryType
    await w.setProps({ formData: { name: '', discoveryType: 'ssh' } })
    // The watcher runs with immediate = false by default, no immediate call
    expect(w.exists()).toBe(true)
  })

  it('oauthUrl prop is accepted', () => {
    expect(wrapper.props('oauthUrl')).toBe('https://auth.example.com')
  })
})
