import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ isSaasApplication: { value: false } }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { value: { baseUrl: { value: 'https://app.example.com' } } },
  }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
    successNotification: vi.fn(),
  }),
}))

const mockCreateCredentialsApi = vi.fn().mockResolvedValue({ id: 1 })
const mockTestCredentialsApi = vi.fn().mockResolvedValue({ discovered: true })

vi.mock('@/modules/asset-management/api/credentials-api', () => ({
  createCredentialsApi: (...args) => mockCreateCredentialsApi(...args),
  testCredentialsApi: (...args) => mockTestCredentialsApi(...args),
}))

vi.mock(
  '@/modules/asset-management/components/discovery-component/test-connection-btn.vue',
  () => ({
    default: {
      name: 'TestConnectionBtn',
      props: ['item', 'testConnection', 'credentialType', 'processing'],
      template: '<div class="test-connection-btn" />',
    },
  })
)

vi.mock('@/modules/asset-management/components/discovery-component/credentials-form.vue', () => ({
  default: {
    name: 'CredentialsForm',
    props: ['formData', 'resetForm', 'oauthUrl', 'scope'],
    template: '<div class="credentials-form" />',
  },
}))

import CredentialDrawer from '../credential-drawer.vue'

const mountComp = () => mount(CredentialDrawer)

describe('CredentialDrawer', () => {
  beforeEach(() => {
    mockCreateCredentialsApi.mockClear()
    mockTestCredentialsApi.mockClear()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen initializes as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('formData initializes as empty object', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.formData).toEqual({})
  })

  it('testProcessing initializes as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.testProcessing).toBe(false)
  })

  it('submitProcessing initializes as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.submitProcessing).toBe(false)
  })

  it('trigger resets formData with defaultData', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(state.formData).toMatchObject({
      discoveryType: 'wmi',
      securityLevel: 'private_authentication',
    })
    vi.useRealTimers()
  })

  it('trigger opens drawer after 400ms timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(state.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('cancelAction sets isDrawerOpen to false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.cancelAction()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('resetForm updates formData', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.resetForm({ discoveryType: 'ssh', name: 'Test' })
    expect(state.formData).toEqual({ discoveryType: 'ssh', name: 'Test' })
  })

  // Test-connection type gating is covered in
  // asset-management/__tests__/helpers/credentials-config.test.js — the drawer just
  // reads TEST_CONNECTION_TYPES in its v-if.

  describe('handleCreateCredential', () => {
    it('calls createCredentialsApi with current formData', async () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.formData = { discoveryType: 'ssh', name: 'My SSH' }
      await state.handleCreateCredential()
      expect(mockCreateCredentialsApi).toHaveBeenCalledWith({
        discoveryType: 'ssh',
        name: 'My SSH',
      })
    })

    it('closes drawer after successful creation', async () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.isDrawerOpen = true
      await state.handleCreateCredential()
      expect(state.isDrawerOpen).toBe(false)
    })

    it('emits refresh after successful creation', async () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      await state.handleCreateCredential()
      expect(wrapper.emitted('refresh')).toBeTruthy()
    })

    it('resets submitProcessing to false after creation', async () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      await state.handleCreateCredential()
      expect(state.submitProcessing).toBe(false)
    })
  })

  describe('testConnection', () => {
    it('calls testCredentialsApi with credentialRest, ipAddress, and pollerId', async () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      const payload = {
        item: { discoveryType: 'snmp', name: 'SNMP Cred' },
        ipAddress: '192.168.1.1',
        pollerId: 42,
      }
      state.testConnection(payload)
      await Promise.resolve()
      expect(mockTestCredentialsApi).toHaveBeenCalledWith({
        credentialRest: payload.item,
        ipAddress: '192.168.1.1',
        pollerId: 42,
      })
    })

    it('sets testProcessing to true during the call', () => {
      mockTestCredentialsApi.mockReturnValueOnce(new Promise(() => {}))
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.testConnection({ item: {}, ipAddress: '1.1.1.1', pollerId: 1 })
      expect(state.testProcessing).toBe(true)
    })

    it('resets testProcessing to false after the call resolves', async () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.testConnection({ item: {}, ipAddress: '1.1.1.1', pollerId: 1 })
      // Flush microtasks so the testCredentialsApi promise and its .finally() resolve
      await Promise.resolve()
      await Promise.resolve()
      expect(state.testProcessing).toBe(false)
    })
  })

  describe('oauthUrl computed', () => {
    it('builds oauthUrl from tenantPrefrences.baseUrl', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.oauthUrl).toBe('https://app.example.com/oauth/callback')
    })
  })
})
