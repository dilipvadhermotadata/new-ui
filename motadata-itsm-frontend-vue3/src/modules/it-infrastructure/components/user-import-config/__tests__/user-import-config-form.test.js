import { vi, describe, it, expect, afterEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@/components/data-picker/sso-config-picker.vue', () => ({
  default: { name: 'SsoConfigPicker', template: '<div />' },
}))

vi.mock('./user-import-config-tab.vue', () => ({
  default: { name: 'UserImportConfigTab', template: '<div />' },
}))

vi.mock('./user-import-mapping-tab.vue', () => ({
  default: { name: 'UserImportMappingTab', template: '<div />' },
}))

vi.mock('../../../api/user-import-api', () => ({
  getSsoUserImportSupportedMappingFieldsApi: vi.fn(() =>
    Promise.resolve([{ key: 'email', defaultValue: null }])
  ),
}))

vi.mock('@/modules/it-infrastructure/helpers/option-map.js', () => ({
  ssoProviderOption: () => [
    { text: 'Azure AD', key: 'azure_ad' },
    { text: 'Google Workspace', key: 'google_workspace' },
  ],
}))

vi.mock('@/components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />' },
}))

import { shallowMount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'
import { slotStubs } from '../../../__tests__/slot-stubs'
import UserImportConfigForm from '../user-import-config-form.vue'
import { getSsoUserImportSupportedMappingFieldsApi } from '../../../api/user-import-api'

const defaultProps = {
  formData: {
    name: 'Test Import',
    enabled: true,
    ssoProvider: 'azure_ad',
    ssoConfigId: null,
    proxyConfigId: null,
    blockUnFoundUser: false,
    attributes: {},
  },
  resetForm: vi.fn(),
}

describe('UserImportConfigForm', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(UserImportConfigForm, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update-default-data on creation', () => {
    const wrapper = shallowMount(UserImportConfigForm, { props: defaultProps })
    expect(wrapper.emitted('update-default-data')).toBeTruthy()
  })

  it('isAllMappingFieldsValid returns true when no attributes set', () => {
    const wrapper = shallowMount(UserImportConfigForm, { props: defaultProps })
    wrapper.vm.supportedAttributes = [{ key: 'email', value: 'Email' }]
    wrapper.vm.ssoFieldMappingOptions = [{ key: 'mail', text: 'Mail' }]
    const result = wrapper.vm.isAllMappingFieldsValid()
    expect(result).toBe(true)
  })

  it('isAllMappingFieldsValid returns false when attribute value not in options', () => {
    const wrapper = shallowMount(UserImportConfigForm, {
      props: {
        ...defaultProps,
        formData: { ...defaultProps.formData, attributes: { email: 'deleted_field' } },
      },
    })
    wrapper.vm.supportedAttributes = [{ key: 'email', value: 'Email' }]
    wrapper.vm.ssoFieldMappingOptions = [{ key: 'mail', text: 'Mail' }]
    const result = wrapper.vm.isAllMappingFieldsValid()
    expect(result).toBe(false)
  })

  it('calls getSsoUserImportSupportedMappingFieldsApi on mount when ssoProvider is set', () => {
    shallowMount(UserImportConfigForm, { props: defaultProps })
    expect(getSsoUserImportSupportedMappingFieldsApi).toHaveBeenCalled()
  })

  describe('rendered form', () => {
    afterEach(() => {
      getSsoUserImportSupportedMappingFieldsApi.mockResolvedValue([
        { key: 'email', defaultValue: null },
      ])
    })

    const stubs = () =>
      slotStubs([
        'MRow',
        'MCol',
        'FlotoFormItem',
        'MSwitch',
        'FlotoDropdownPicker',
        'MCheckbox',
        'MTab',
        'MTabPane',
        'UserImportConfigTab',
        'UserImportMappingTab',
        'SsoConfigPicker',
        'ProxyServerPicker',
      ])
    const mountForm = async (formData, resetForm = vi.fn()) => {
      const fd = reactive(formData)
      const wrapper = fullMount(UserImportConfigForm, {
        props: { formData: fd, resetForm },
        global: { stubs: stubs() },
      })
      await flushPromises()
      return { wrapper, fd, resetForm }
    }

    it('updates enabled and block-missing-users from child events', async () => {
      const { wrapper, fd } = await mountForm({ name: 'n', ssoProvider: 'azure_ad' })
      await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
      await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change', true)
      expect(fd.enabled).toBe(true)
      expect(fd.blockUnFoundUser).toBe(true)
    })

    it('shows the config tab only and hides the mapping tab for a new google workspace config', async () => {
      const { wrapper } = await mountForm({ name: 'n', ssoProvider: 'google_workspace' })
      expect(wrapper.findAllComponents({ name: 'MTabPane' })).toHaveLength(1)
      expect(wrapper.findComponent({ name: 'UserImportConfigTab' }).exists()).toBe(true)
      expect(getSsoUserImportSupportedMappingFieldsApi).toHaveBeenCalledWith(
        'google_workspace',
        true,
        { id: undefined }
      )
    })

    it('maps google workspace response into attributes and mapping options', async () => {
      getSsoUserImportSupportedMappingFieldsApi.mockResolvedValue({
        defaultFieldMapping: [{ key: 'email' }],
        ssoFieldMappingOptions: [{ key: 'mail' }],
      })
      const { wrapper } = await mountForm({ id: 5, ssoProvider: 'google_workspace' })
      expect(wrapper.findAllComponents({ name: 'MTabPane' })).toHaveLength(2)
      expect(wrapper.vm.$.setupState.supportedAttributes).toEqual([{ key: 'email' }])
      expect(wrapper.vm.$.setupState.ssoFieldMappingOptions).toEqual([{ key: 'mail' }])
    })

    it('falls back to empty lists when google response has no data', async () => {
      getSsoUserImportSupportedMappingFieldsApi.mockResolvedValue({})
      const { wrapper } = await mountForm({ id: 5, ssoProvider: 'google_workspace' })
      expect(wrapper.vm.$.setupState.supportedAttributes).toEqual([])
      expect(wrapper.vm.$.setupState.ssoFieldMappingOptions).toEqual([])
    })

    it('renders the mapping tab content when selected', async () => {
      const { wrapper } = await mountForm({ id: 1, ssoProvider: 'azure_ad' })
      wrapper.vm.$.setupState.currentTab = 'mapping'
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'UserImportMappingTab' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'UserImportConfigTab' }).exists()).toBe(false)
    })

    it('does not fetch mapping when no provider is selected', async () => {
      getSsoUserImportSupportedMappingFieldsApi.mockClear()
      await mountForm({ name: 'n' })
      expect(getSsoUserImportSupportedMappingFieldsApi).not.toHaveBeenCalled()
    })

    it('resets the form with default values when the provider changes', async () => {
      getSsoUserImportSupportedMappingFieldsApi.mockResolvedValue([
        { key: 'email', defaultValue: 'mail' },
        { key: 'phone' },
      ])
      const { wrapper, fd, resetForm } = await mountForm({
        name: 'n',
        enabled: true,
        ssoProvider: 'google_workspace',
        id: 9,
      })
      await wrapper
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 'azure_ad')
      await flushPromises()
      expect(fd.ssoProvider).toBe('azure_ad')
      expect(wrapper.vm.$.setupState.currentTab).toBe('configuration')
      expect(resetForm).toHaveBeenCalledWith({
        name: 'n',
        attributes: { email: 'mail' },
        ssoProvider: 'azure_ad',
        enabled: true,
        groupFilter: null,
        notificationEmail: [],
      })
    })

    it('onChange to google workspace passes the id and uses default mapping', async () => {
      getSsoUserImportSupportedMappingFieldsApi.mockResolvedValue({
        defaultFieldMapping: [{ key: 'a', defaultValue: 'b' }],
        ssoFieldMappingOptions: [],
      })
      const { wrapper, resetForm } = await mountForm({ id: 3, name: 'n', ssoProvider: 'azure_ad' })
      await wrapper
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 'google_workspace')
      await flushPromises()
      expect(getSsoUserImportSupportedMappingFieldsApi).toHaveBeenLastCalledWith(
        'google_workspace',
        true,
        { id: 3 }
      )
      expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ attributes: { a: 'b' } }))
    })
  })
})
