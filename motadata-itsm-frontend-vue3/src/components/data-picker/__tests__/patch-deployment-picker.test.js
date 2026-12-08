import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/patch-management/api/deployment-policy-api', () => ({
  getDeploymentPoliciesApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Deploy A' },
      { id: 2, name: 'Deploy B' },
    ],
  }),
}))

import PatchDeploymentPicker from '@components/data-picker/patch-deployment-picker.vue'

describe('PatchDeploymentPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(PatchDeploymentPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('fetches deployment policies on mount', async () => {
    const { getDeploymentPoliciesApi } = await import('@/modules/patch-management/api/deployment-policy-api')
    wrap()
    await flushPromises()
    expect(getDeploymentPoliciesApi).toHaveBeenCalledWith({})
  })

  it('maps items with key=id and text=name', async () => {
    const w = wrap()
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Deploy A', value: 1 })
  })
})
