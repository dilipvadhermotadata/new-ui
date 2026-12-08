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
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: [] } })),
}))
vi.mock('@/utils/password', () => ({ getDecryptedPassword: vi.fn((p) => p) }))
vi.mock('@/components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<span/>' },
}))
vi.mock('@/components/data-picker/credentials-picker.vue', () => ({
  default: { name: 'CredentialsPicker', template: '<span/>' },
}))
vi.mock('@/components/data-picker/credential-profile-picker.vue', () => ({
  default: { name: 'CredentialProfilePicker', template: '<span/>' },
}))
vi.mock('@/components/item-creation-forms/credential-drawer.vue', () => ({
  default: { name: 'CredentialDrawer', template: '<span/>' },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/agent-network-scan-computer-selection-component.vue',
  () => ({
    default: { name: 'AgentNetworkScanComputerSelectionComponent', template: '<span/>' },
  })
)
vi.mock('@/components/comma-separated-ip-address.vue', () => ({
  default: { name: 'CommaSeparatedIpAddress', template: '<span/>' },
}))
vi.mock('@/components/data-picker/poller-config-picker.vue', () => ({
  default: { name: 'PollerConfigPicker', template: '<span/>' },
}))

import AgentNetworkScanForm from '@/modules/asset-management/components/discovery-component/agent-network-scan-form.vue'

describe('AgentNetworkScanForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentNetworkScanForm, {
      props: {
        formData: {
          name: '',
          fetchFromDomain: false,
          ipRangeType: 'entire_network',
          pollerCommunication: false,
        },
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('validateAddComputer returns false when required fields empty', () => {
    expect(wrapper.vm.validateAddComputer).toBe(false)
  })

  it('credentialRenderCount defaults to 1', () => {
    expect(wrapper.vm.credentialRenderCount).toBe(1)
  })

  it('ipRangeTypeOptions has 3 options', () => {
    expect(wrapper.vm.ipRangeTypeOptions).toHaveLength(3)
  })

  it('pollerCommunicationOptions has 2 options', () => {
    expect(wrapper.vm.pollerCommunicationOptions).toHaveLength(2)
  })

  it('validateAddComputer returns true when all domain fields are set', async () => {
    await wrapper.setProps({
      formData: {
        domainControllerName: 'DC1',
        domainName: 'example.com',
        userName: 'admin',
        password: 'secret',
        fetchFromDomain: true,
        pollerCommunication: false,
      },
    })
    expect(wrapper.vm.validateAddComputer).toBe(true)
  })
})

describe('AgentNetworkScanForm bindings', () => {
  const build = (data = {}, props = {}) => {
    const formData = reactive({ ...data })
    const wrapper = mount(AgentNetworkScanForm, {
      props: { formData, ...props },
      global: {
        plugins: [createPinia()],
        stubs: { MTooltip: { template: '<div class="tip"><slot name="trigger" /><slot /></div>' } },
      },
    })
    return { wrapper, formData }
  }
  const emitAll = (wrapper, comp, value) =>
    wrapper.findAllComponents({ name: comp }).forEach((c) => c.vm.$emit('update:modelValue', value))

  it('domain mode: writes all bound controls', async () => {
    const { wrapper, formData } = build({ fetchFromDomain: true, pollerCommunication: true })
    emitAll(wrapper, 'FlotoFormItem', 'v')
    emitAll(wrapper, 'MSwitch', true)
    emitAll(wrapper, 'MRadioGroup', true)
    emitAll(wrapper, 'PasswordInput', 'pw')
    emitAll(wrapper, 'AgentNetworkScanComputerSelectionComponent', ['1.1.1.1'])
    emitAll(wrapper, 'CredentialProfilePicker', 5)
    emitAll(wrapper, 'PollerConfigPicker', 8)
    await nextTick()
    expect(formData.name).toBe('v')
    expect(formData.host).toBe('v')
    expect(formData.domainName).toBe('v')
    expect(formData.userName).toBe('v')
    expect(formData.ou).toBe('v')
    expect(formData.password).toBe('pw')
    expect(formData.ipList).toEqual(['1.1.1.1'])
    expect(formData.credentialProfileId).toBe(5)
    expect(formData.pollerId).toBe(8)
    expect(formData.pollerCommunication).toBe(true)
  })

  it('poller change is a no-op that does not throw', () => {
    const { wrapper } = build({ fetchFromDomain: false, ipRangeType: 'entire_network' })
    expect(() =>
      wrapper.findComponent({ name: 'PollerConfigPicker' }).vm.$emit('change', 3)
    ).not.toThrow()
  })

  it('specific range mode renders start and end fields', async () => {
    const { wrapper, formData } = build({ fetchFromDomain: false, ipRangeType: 'specific_range' })
    emitAll(wrapper, 'FlotoFormItem', '9.9.9.9')
    emitAll(wrapper, 'CommaSeparatedIpAddress', 'ex')
    emitAll(wrapper, 'CredentialsPicker', [1])
    await nextTick()
    expect(formData.ipRangeStart).toBe('9.9.9.9')
    expect(formData.ipRangeEnd).toBe('9.9.9.9')
    expect(formData.description).toBe('9.9.9.9')
    expect(formData.excludeIpListInScan).toBe('ex')
    expect(formData.credentialIds).toEqual([1])
  })

  it('comma separated mode renders the ip list instead of exclude list', async () => {
    const { wrapper, formData } = build({
      fetchFromDomain: false,
      ipRangeType: 'comma_separated_ips',
    })
    emitAll(wrapper, 'CommaSeparatedIpAddress', '1.1.1.1,2.2.2.2')
    await nextTick()
    expect(wrapper.findAllComponents({ name: 'CommaSeparatedIpAddress' })).toHaveLength(1)
    expect(formData.ipList).toBe('1.1.1.1,2.2.2.2')
  })

  it('shows the dhcp note', () => {
    const { wrapper } = build({ ipRangeType: 'entire_network', hostResolutionType: 'dhcp' })
    expect(wrapper.text()).toContain('dns_configuration_required_note')
  })

  describe('handleCredentialCreated', () => {
    it('bumps render count and appends the new credential', () => {
      const { wrapper, formData } = build({ credentialIds: [1] })
      wrapper.findComponent({ name: 'CredentialDrawer' }).vm.$emit('refresh', { id: 2 })
      expect(wrapper.vm.$.setupState.credentialRenderCount).toBe(2)
      expect(formData.credentialIds).toEqual([1, 2])
    })

    it('does not duplicate an already selected credential', () => {
      const { wrapper, formData } = build({ credentialIds: [2] })
      wrapper.vm.$.setupState.handleCredentialCreated({ id: 2 })
      expect(formData.credentialIds).toEqual([2])
    })

    it('starts a list when none exists and ignores empty payloads', () => {
      const { wrapper, formData } = build({})
      wrapper.vm.$.setupState.handleCredentialCreated(null)
      expect(formData.credentialIds).toBeUndefined()
      expect(wrapper.vm.$.setupState.credentialRenderCount).toBe(2)
      wrapper.vm.$.setupState.handleCredentialCreated({ id: 7 })
      expect(formData.credentialIds).toEqual([7])
    })
  })
})
