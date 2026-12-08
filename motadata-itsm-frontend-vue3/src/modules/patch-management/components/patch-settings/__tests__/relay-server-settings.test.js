/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/relay-server-settings.vue
 * @description Tests data loading, form submission, v-model bindings, and toggle behavior for the RelayServerSettings component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { bindingStub, bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@components/data-picker/remote-office-picker.vue', () =>
  bindingStub('RemoteOfficePicker', ['modelValue', 'multiple'])
)

vi.mock('../../../patch-management-api', () => ({
  getRelayServerConfigurationApi: vi.fn().mockResolvedValue({
    allowDownloadFromInternetInRemoteOffice: false,
    remoteOfficeIds: [],
  }),
  updateRelayServerConfigurationApi: vi.fn().mockResolvedValue({
    allowDownloadFromInternetInRemoteOffice: true,
  }),
}))

import RelayServerSettings from '../relay-server-settings.vue'
import { getRelayServerConfigurationApi, updateRelayServerConfigurationApi } from '../../../patch-management-api'

describe('RelayServerSettings Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(RelayServerSettings).exists()).toBe(true)
  })

  it('fetches relay config on created', () => {
    shallowMount(RelayServerSettings)
    expect(getRelayServerConfigurationApi).toHaveBeenCalled()
  })

  it('calls update API on submit', async () => {
    const wrapper = shallowMount(RelayServerSettings)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    wrapper.vm.handleSubmit()
    expect(updateRelayServerConfigurationApi).toHaveBeenCalled()
  })

  it('sets processing during submit', () => {
    const wrapper = shallowMount(RelayServerSettings)
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('getRelayServerConfiguration sets loading false after API response', async () => {
    const wrapper = shallowMount(RelayServerSettings)
    await flushPromises()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('getRelayServerConfiguration assigns data to relayServerSettingsData', async () => {
    const wrapper = shallowMount(RelayServerSettings)
    await flushPromises()
    expect(wrapper.vm.relayServerSettingsData.allowDownloadFromInternetInRemoteOffice).toBe(false)
  })

  it('handleSubmit resets processing after success', async () => {
    const wrapper = shallowMount(RelayServerSettings)
    await flushPromises()
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit calls getRelayServerConfiguration again after update', async () => {
    const wrapper = shallowMount(RelayServerSettings)
    await flushPromises()
    vi.clearAllMocks()
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(getRelayServerConfigurationApi).toHaveBeenCalled()
  })

  describe('template binding keys', () => {
    it('binds relayServerSettingsData to MSwitch and RemoteOfficePicker', async () => {
      getRelayServerConfigurationApi.mockResolvedValueOnce({
        allowDownloadFromInternetInRemoteOffice: true,
        remoteOfficeIds: [5, 6],
      })
      const wrapper = mount(RelayServerSettings, {
        global: {
          stubs: {
            MSwitch: bindingStubComponent('MSwitch', ['checked']),
          },
        },
      })
      await flushPromises()
      expectBound(wrapper, 'MSwitch', 'checked', true)
      expectBound(wrapper, 'RemoteOfficePicker', 'modelValue', [5, 6])
    })
  })
})
