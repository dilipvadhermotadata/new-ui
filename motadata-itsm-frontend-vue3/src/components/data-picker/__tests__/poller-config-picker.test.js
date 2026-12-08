import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getDiscoverPollerConfigApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Poller A' },
        { id: 2, name: 'Poller B' },
      ],
    })
  ),
}))

import PollerConfigPicker from '@components/data-picker/poller-config-picker.vue'
import { getDiscoverPollerConfigApi } from '@/modules/asset-management/api/discovery-agents-api'

describe('PollerConfigPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders and loads options on mount', async () => {
    const wrapper = mount(PollerConfigPicker)
    await flushPromises()
    const opts = wrapper.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Poller A' })
  })

  it('calls API with nmapEnabled based on showNmapPoller prop', async () => {
    mount(PollerConfigPicker, { props: { showNmapPoller: true } })
    await flushPromises()
    expect(getDiscoverPollerConfigApi).toHaveBeenCalledWith({
      nmapEnabled: true,
    })
  })

  it('has unassignedValue of null', () => {
    expect(mount(PollerConfigPicker).vm.$.setupState.unassignedValue).toBeNull()
  })

  it('sets default value when mandatory and no modelValue', async () => {
    const wrapper = mount(PollerConfigPicker, { props: { mandatory: true } })
    await flushPromises()
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1]).toEqual([1])
  })
})
