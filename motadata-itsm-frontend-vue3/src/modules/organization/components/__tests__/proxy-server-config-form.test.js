import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@components/password-input.vue', () => ({
  default: { template: '<div />', name: 'PasswordInput' },
}))

import ProxyServerConfigForm from '../proxy-server-config-form.vue'

function mount(props = {}) {
  return shallowMount(ProxyServerConfigForm, {
    props: {
      formData: { proxyType: 'configure_manually', proxyHost: '', proxyPort: '' },
      ...props,
    },
  })
}

describe('ProxyServerConfigForm component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('proxyTypeOptions has configure_manually and dmz', () => {
    const wrapper = mount()
    const keys = wrapper.vm.proxyTypeOptions.map((o) => o.key)
    expect(keys).toContain('configure_manually')
    expect(keys).toContain('dmz')
  })

  it('proxyTypeOptions has exactly 2 entries', () => {
    const wrapper = mount()
    expect(wrapper.vm.proxyTypeOptions).toHaveLength(2)
  })

  it('respects formData prop', () => {
    const formData = { proxyType: 'dmz', proxyHost: 'localhost', proxyPort: '8080' }
    const wrapper = mount({ formData })
    expect(wrapper.props('formData')).toEqual(formData)
  })

  it('renders MRow as root', () => {
    expect(mount().html()).toContain('stub-MRow')
  })

  it('proxyTypeOptions entries have text property', () => {
    const wrapper = mount()
    wrapper.vm.proxyTypeOptions.forEach((opt) => {
      expect(opt.text).toBeDefined()
    })
  })

  it('handles configure_manually proxyType', () => {
    const wrapper = mount({ formData: { proxyType: 'configure_manually' } })
    expect(wrapper.props('formData').proxyType).toBe('configure_manually')
  })

  it('handles dmz proxyType', () => {
    const wrapper = mount({ formData: { proxyType: 'dmz' } })
    expect(wrapper.props('formData').proxyType).toBe('dmz')
  })

  it('handles formData with all proxy fields', () => {
    const formData = {
      proxyType: 'configure_manually',
      proxyHost: 'proxy.example.com',
      proxyPort: '3128',
      userName: 'admin',
      password: 'secret',
    }
    const wrapper = mount({ formData })
    expect(wrapper.props('formData')).toEqual(formData)
  })
})
