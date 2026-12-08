import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/integration/api-credential-api', () => ({
  getApiCredentialsApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Cred A' },
      { id: 2, name: 'Cred B', text: 'Cred B Text' },
    ],
  }),
}))

import ApiCredentialPicker from '@components/data-picker/api-credential-picker.vue'

describe('ApiCredentialsPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(ApiCredentialPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has searchable default true', () => {
    expect(wrap().props('searchable')).toBe(true)
  })

  it('fetches credentials on mount', async () => {
    const { getApiCredentialsApi } = await import('@/modules/integration/api-credential-api')
    wrap()
    await flushPromises()
    expect(getApiCredentialsApi).toHaveBeenCalledWith({})
  })

  it('maps loaded credentials with key=id', async () => {
    const w = wrap()
    await flushPromises()
    const options = w.vm.$.setupState.options
    expect(options).toHaveLength(2)
    expect(options[0]).toMatchObject({ key: 1, text: 'Cred A' })
    expect(options[1]).toMatchObject({ key: 2, text: 'Cred B Text' })
  })

  it('has unassignedValue of 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })
})
