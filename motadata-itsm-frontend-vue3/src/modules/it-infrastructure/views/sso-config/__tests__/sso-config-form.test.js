import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('./sso-config-mapping-input.vue', () => ({
  default: { name: 'SsoConfigMapping', template: '<div />' },
}))

import { shallowMount, mount as fullMount } from '@vue/test-utils'
import { reactive } from 'vue'
import { slotStubs, scopedStub, emitFrom } from '../../../__tests__/slot-stubs'
import { createPinia, setActivePinia } from 'pinia'
import SsoConfigForm from '../sso-config-form.vue'
import { copyToClipboard } from '@/utils/copy-to-clipboard'

const defaultProps = {
  formData: {
    id: 42,
    name: 'TestSSO',
    spEntityId: 'serviceops-sp-123',
    spAssertionUrl: 'https://app.example.com/sso/callback',
    ssoProvider: 'azure_ad',
    autoCreateUser: true,
  },
  mappingKeyOptions: [{ text: 'Email', key: 'email' }],
  ssoProviderOptions: [
    { text: 'Azure AD', key: 'azure_ad', value: 'azure_ad' },
    { text: 'Other', key: 'custom', value: 'custom' },
  ],
}

const stubs = {
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  FlotoFormItem: { template: '<div><slot /></div>' },
  MRadioGroup: { template: '<div />' },
  MSwitch: { template: '<input type="checkbox" />' },
  MInput: { template: '<input><slot name="addonAfter" /></input>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MIcon: { template: '<i />' },
  MButton: { template: '<button><slot /></button>' },
  FlotoAttachment: { template: '<div />' },
  FlotoDownloadLink: { template: '<div><slot name="trigger" :downloading="false" /></div>' },
  SsoConfigMapping: { template: '<div />' },
}

describe('SsoConfigForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('downloadDetails computed returns correct url and fileName', () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    expect(wrapper.vm.downloadDetails.url).toBe('sso/saml/metadata/42')
    expect(wrapper.vm.downloadDetails.fileName).toBe('serviceops_metadata_serviceops-sp-123.xml')
  })

  it('handleSpEntityId calls copyToClipboard with spEntityId', () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    wrapper.vm.handleSpEntityId()
    expect(copyToClipboard).toHaveBeenCalledWith('serviceops-sp-123')
    expect(wrapper.vm.copySpEntityId).toBe(true)
  })

  it('handleSpAssertionUrl calls copyToClipboard with spAssertionUrl', () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    wrapper.vm.handleSpAssertionUrl()
    expect(copyToClipboard).toHaveBeenCalledWith('https://app.example.com/sso/callback')
    expect(wrapper.vm.copySpAssertionUrl).toBe(true)
  })

  it('handleSpSingleLogoutUrl calls copyToClipboard with spSingleLogoutUrl', () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: {
        ...defaultProps,
        formData: { ...defaultProps.formData, spSingleLogoutUrl: 'https://logout.example.com' },
      },
      global: { stubs },
    })
    wrapper.vm.handleSpSingleLogoutUrl()
    expect(copyToClipboard).toHaveBeenCalledWith('https://logout.example.com')
    expect(wrapper.vm.copySpSingleLogoutUrl).toBe(true)
  })

  it('initial copy flags are false', () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    expect(wrapper.vm.copySpEntityId).toBe(false)
    expect(wrapper.vm.copySpAssertionUrl).toBe(false)
    expect(wrapper.vm.copySpSingleLogoutUrl).toBe(false)
  })

  it('downloadDetails updates when formData.id changes', async () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    await wrapper.setProps({
      formData: { ...defaultProps.formData, id: 99, spEntityId: 'new-entity' },
    })
    expect(wrapper.vm.downloadDetails.url).toBe('sso/saml/metadata/99')
    expect(wrapper.vm.downloadDetails.fileName).toBe('serviceops_metadata_new-entity.xml')
  })

  it('mappingKeyOptions prop defaults to empty array', () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: {
        formData: defaultProps.formData,
        ssoProviderOptions: defaultProps.ssoProviderOptions,
      },
      global: { stubs },
    })
    expect(wrapper.props('mappingKeyOptions')).toEqual([])
  })

  it('accepts custom mappingKeyOptions', () => {
    const options = [
      { key: 'name', text: 'Name' },
      { key: 'email', text: 'Email' },
    ]
    const wrapper = shallowMount(SsoConfigForm, {
      props: { ...defaultProps, mappingKeyOptions: options },
      global: { stubs },
    })
    expect(wrapper.props('mappingKeyOptions')).toEqual(options)
  })

  it('respects ssoProviderOptions prop', () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: defaultProps,
      global: { stubs },
    })
    expect(wrapper.props('ssoProviderOptions').length).toBe(2)
  })

  it('renders custom provider with logo and login button name', () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: {
        ...defaultProps,
        formData: { ...defaultProps.formData, ssoProvider: 'custom' },
      },
      global: { stubs },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders without id (no download item)', () => {
    const wrapper = shallowMount(SsoConfigForm, {
      props: {
        ...defaultProps,
        formData: { ...defaultProps.formData, id: null },
      },
      global: { stubs },
    })
    expect(wrapper.exists()).toBe(true)
  })

  describe('rendered bindings', () => {
    const mountFull = (formData) => {
      const fd = reactive({
        id: 1,
        spEntityId: 'sp',
        spAssertionUrl: 'au',
        spSingleLogoutUrl: 'lo',
        ...formData,
      })
      const wrapper = fullMount(SsoConfigForm, {
        props: { ...defaultProps, formData: fd },
        global: {
          stubs: {
            ...slotStubs([
              'MRow',
              'MCol',
              'FlotoFormItem',
              'MRadioGroup',
              'MSwitch',
              'MInput',
              'MTooltip',
              'MIcon',
              'MButton',
              'FlotoAttachment',
              'SsoConfigMapping',
            ]),
            FlotoDownloadLink: scopedStub('FlotoDownloadLink', { downloading: true }),
          },
        },
      })
      return { wrapper, fd }
    }

    it('writes name and provider into formData', async () => {
      const { wrapper, fd } = mountFull({ ssoProvider: 'azure_ad' })
      await emitFrom(wrapper, '#name-input', 'update:modelValue', 'New name')
      expect(fd.name).toBe('New name')
      await emitFrom(wrapper, ['MRadioGroup', 0], 'update:modelValue', 'custom')
      expect(fd.ssoProvider).toBe('custom')
      await wrapper.vm.$nextTick()
      await emitFrom(wrapper, ['FlotoAttachment', 0], 'update:modelValue', [{ refFileName: 'f' }])
      expect(fd.ssoIcon).toEqual([{ refFileName: 'f' }])
      await emitFrom(wrapper, '#button-btn-name-input', 'update:modelValue', 'Login')
      expect(fd.loginButtonText).toBe('Login')
    })

    it('hides custom provider fields for non-custom providers', () => {
      const { wrapper } = mountFull({ ssoProvider: 'azure_ad' })
      expect(wrapper.find('#logo-picker').exists()).toBe(false)
    })

    it('copies each service provider value and resets the copied flag on mouseleave', async () => {
      const { wrapper } = mountFull({ ssoProvider: 'azure_ad' })
      const triggers = wrapper.findAll('.cursor-pointer')
      expect(triggers).toHaveLength(3)
      const expected = ['sp', 'au', 'lo']
      const flags = ['copySpEntityId', 'copySpAssertionUrl', 'copySpSingleLogoutUrl']
      for (const [i, el] of triggers.entries()) {
        await el.trigger('click')
        expect(copyToClipboard).toHaveBeenLastCalledWith(expected[i])
        expect(wrapper.vm.$.setupState[flags[i]]).toBe(true)
        await el.trigger('mouseleave')
        expect(wrapper.vm.$.setupState[flags[i]]).toBe(false)
      }
    })

    it('renders the download button in loading state', () => {
      const { wrapper } = mountFull({ ssoProvider: 'azure_ad' })
      const btn = wrapper.find('#download-btn')
      expect(btn.exists()).toBe(true)
      expect(btn.text()).toBe('download')
    })
  })
})
