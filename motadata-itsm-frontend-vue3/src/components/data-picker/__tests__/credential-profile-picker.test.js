import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getCredentialProfileApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Profile A', disabled: true },
      { id: 2, name: 'Profile B', disabled: false },
    ],
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    INTEGRATION_CONNECTOR: 'integration_connector',
    FILE_SERVER: 'file_server',
    AGENT: 'agent',
  },
}))

import CredentialProfilePicker from '@components/data-picker/credential-profile-picker.vue'

describe('CredentialProfilePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(CredentialProfilePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('searchable')).toBe(true)
    expect(w.props('allowOnlyEnabledOption')).toBe(false)
    expect(w.props('credentialProfileType')).toBe('agent')
  })

  it('fetches profiles on mount', async () => {
    const { getCredentialProfileApi } = await import('@/modules/asset-management/api/discovery-agents-api')
    wrap()
    await flushPromises()
    expect(getCredentialProfileApi).toHaveBeenCalled()
  })

  it('maps loaded profiles with key=id', async () => {
    const w = wrap()
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Profile A' })
  })

  it('when allowOnlyEnabledOption is false, disabled field is omitted', async () => {
    const w = wrap({ allowOnlyEnabledOption: false })
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts[0]).not.toHaveProperty('disabled')
  })

  it('when allowOnlyEnabledOption is true, disabled field is preserved', async () => {
    const w = wrap({ allowOnlyEnabledOption: true })
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts[0]).toHaveProperty('disabled', true)
  })

  it('credentialProfileTypeForAPi returns correct type for integration_connector', () => {
    const w = wrap({ credentialProfileType: 'integration_connector' })
    expect(w.vm.$.setupState.credentialProfileTypeForAPi).toBe('integration_connector')
  })

  it('credentialProfileTypeForAPi returns correct type for file_server', () => {
    const w = wrap({ credentialProfileType: 'file_server' })
    expect(w.vm.$.setupState.credentialProfileTypeForAPi).toBe('file_server')
  })

  it('credentialProfileTypeForAPi defaults to agent', () => {
    const w = wrap({ credentialProfileType: 'unknown' })
    expect(w.vm.$.setupState.credentialProfileTypeForAPi).toBe('agent')
  })
})
