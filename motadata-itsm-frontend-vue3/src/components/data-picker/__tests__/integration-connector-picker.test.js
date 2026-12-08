import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@modules/integration/integration-connector-api', () => ({
  getIntegrationConnectorsApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Connector A', enabled: true },
      { id: 2, name: 'Connector B', enabled: false },
    ],
  }),
}))

import IntegrationConnectorPicker from '@components/data-picker/integration-connector-picker.vue'

describe('IntegrationConnectorPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(IntegrationConnectorPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('searchable')).toBe(false)
    expect(w.props('onlyEnabledOptions')).toBe(false)
  })

  it('has unassignedValue of 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })

  it('fetches connectors on mount', async () => {
    const { getIntegrationConnectorsApi } = await import('@modules/integration/integration-connector-api')
    wrap()
    await flushPromises()
    expect(getIntegrationConnectorsApi).toHaveBeenCalled()
  })

  it('maps items with key=id and text=name', async () => {
    const w = wrap()
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Connector A' })
  })

  it('filters to only enabled when onlyEnabledOptions is true', async () => {
    const w = wrap({ onlyEnabledOptions: true })
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(1)
    expect(opts[0].text).toBe('Connector A')
  })
})
