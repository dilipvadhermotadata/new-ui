import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('@/components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />' },
}))

vi.mock('./login-provider-fields.vue', () => ({
  default: { name: 'LoginProviderFields', template: '<div />' },
}))

vi.mock('../../../api/custom-sso-config-api', () => ({
  getCustomSsoConfigMappingSupportedDataApi: vi.fn(() =>
    Promise.resolve([
      { key: 'username', displayName: 'Username', inputType: 'text' },
      { key: 'password', displayName: 'Password', inputType: 'password' },
    ])
  ),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import CustomSsoConfigForm from '../custom-sso-config-form.vue'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import { getCustomSsoConfigMappingSupportedDataApi } from '../../../api/custom-sso-config-api'

const defaultProps = {
  formData: {
    id: null,
    name: '',
    spEntityId: 'serviceops-sp-test123',
    customSsoProvider: 'darwinbox',
    attributes: {},
  },
  customSsoProviderOptions: [{ text: 'Darwinbox', key: 'darwinbox', value: 'darwinbox' }],
}

const stubs = {
  MRow: true,
  MCol: true,
  FlotoFormItem: true,
  MInput: true,
  MTooltip: true,
  MIcon: true,
  FlotoDropdownPicker: true,
  ProxyServerPicker: true,
  LoginProviderFields: true,
}

describe('CustomSsoConfigForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CustomSsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('spLoginUrl computed uses spEntityId and window.location.origin', () => {
    const wrapper = shallowMount(CustomSsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    expect(wrapper.vm.spLoginUrl).toContain('serviceops-sp-test123')
    expect(wrapper.vm.spLoginUrl).toContain('/api/public/customsso/')
    expect(wrapper.vm.spLoginUrl).toContain('/ssologin')
  })

  it('handleSpEntityId calls copyToClipboard with spEntityId', () => {
    const wrapper = shallowMount(CustomSsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    wrapper.vm.handleSpEntityId()
    expect(copyToClipboard).toHaveBeenCalledWith('serviceops-sp-test123')
    expect(wrapper.vm.copySpEntityId).toBe(true)
  })

  it('handleSpLoginUrl calls copyToClipboard with spLoginUrl', () => {
    const wrapper = shallowMount(CustomSsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    wrapper.vm.handleSpLoginUrl()
    expect(copyToClipboard).toHaveBeenCalledWith(wrapper.vm.spLoginUrl)
    expect(wrapper.vm.copySpLoginUrl).toBe(true)
  })

  it('getCustomSsoConfigMappingSupportedData calls the API and populates supportedAttributes', async () => {
    const wrapper = shallowMount(CustomSsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    await nextTick()
    expect(getCustomSsoConfigMappingSupportedDataApi).toHaveBeenCalledWith('darwinbox')
    expect(wrapper.vm.supportedAttributes.length).toBe(2)
  })
})
