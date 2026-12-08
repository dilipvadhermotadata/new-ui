import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/asset-management/api/credentials-api', () => ({
  getCredentialsApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'SSH Key', text: null },
      { id: 2, name: 'SNMP v3', text: 'SNMP Credential' },
    ],
  }),
}))

import CredentialsPicker from '@components/data-picker/credentials-picker.vue'
import { getCredentialsApi } from '@/modules/asset-management/api/credentials-api'

describe('CredentialsPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (props = {}) =>
    mount(CredentialsPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('fetches credentials on mount', async () => {
    wrap()
    await flushPromises()
    expect(getCredentialsApi).toHaveBeenCalledWith({})
  })

  it('maps items with text fallback to name', async () => {
    const w = wrap()
    await flushPromises()
    const options = w.vm.$.setupState.options
    expect(options[0]).toMatchObject({ text: 'SSH Key', key: 1 })
    expect(options[1]).toMatchObject({ text: 'SNMP Credential', key: 2 })
  })

  it('passes discoveryType filter when provided', async () => {
    wrap({ discoveryType: 'snmp' })
    await flushPromises()
    expect(getCredentialsApi).toHaveBeenCalledWith({ discoveryType: 'snmp' })
  })

  it('passes omittedTypes filter when provided', async () => {
    wrap({ omittedTypes: ['ssh', 'wmi'] })
    await flushPromises()
    expect(getCredentialsApi).toHaveBeenCalledWith({ omittedTypes: ['ssh', 'wmi'] })
  })

  it('handles API error gracefully', async () => {
    getCredentialsApi.mockRejectedValueOnce(new Error('fail'))
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const w = wrap()
    await flushPromises()
    expect(w.vm.$.setupState.options).toEqual([])
    consoleSpy.mockRestore()
  })
})
