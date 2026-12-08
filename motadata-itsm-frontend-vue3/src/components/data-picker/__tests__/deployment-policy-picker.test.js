import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const mockFetch = vi.fn().mockResolvedValue(undefined)

vi.mock('@/state/deployment-policy/deploymentPolicyStore', () => ({
  useDeploymentPolicyStore: () => ({
    options: [
      { key: 1, text: 'Policy A' },
      { key: 2, text: 'Policy B' },
    ],
    fetch: mockFetch,
  }),
}))

import DeploymentPolicyPicker from '@components/data-picker/deployment-policy-picker.vue'

describe('DeploymentPolicyPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(DeploymentPolicyPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('calls store.fetch on mount', async () => {
    wrap()
    await flushPromises()
    expect(mockFetch).toHaveBeenCalled()
  })

  it('options come from store', () => {
    const w = wrap()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Policy A' })
  })
})
