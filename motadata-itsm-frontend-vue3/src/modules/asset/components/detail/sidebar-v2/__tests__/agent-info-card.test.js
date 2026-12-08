/**
 * Test type: Component
 * Covers: modules/asset/components/detail/sidebar-v2/agent-info-card.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetAgentByAssetApi = vi.fn()
vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getAgentByAssetApi: (...args) => mockGetAgentByAssetApi(...args),
}))

vi.mock('@/modules/asset/components/action-menu-items/scan-now.vue', () => ({
  default: {
    name: 'ScanNow',
    // Boolean-typed so Vue casts the bare `as-button` shorthand attribute to
    // `true`, the same rule the real ScanNow's prop declaration relies on.
    props: {
      asButton: { type: Boolean, default: false },
      resourceId: {},
      moduleName: {},
      asset: {},
      updateApi: {},
    },
    template: '<div class="stub-ScanNow" />',
  },
}))

import AgentInfoCard from '@/modules/asset/components/detail/sidebar-v2/agent-info-card.vue'

// The global FlotoDot stub declares no props, so `:bg`/`:size` land as
// fallthrough attrs rather than tracked props — override it locally.
const FlotoDotStub = { name: 'FlotoDot', props: ['bg', 'size'], template: '<span />' }

function mountCard(props = {}) {
  return mount(AgentInfoCard, {
    props: {
      resource: { id: 1 },
      moduleName: 'asset_hardware',
      updateApi: vi.fn(),
      ...props,
    },
    global: { stubs: { FlotoDot: FlotoDotStub } },
  })
}

describe('AssetAgentInfoCard', () => {
  it('renders nothing when the module does not support agents', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1' })
    const wrapper = mountCard({
      moduleName: 'asset_software',
      resource: { id: 1, origin: 'agent' },
    })
    await flushPromises()
    expect(wrapper.find('.apv2-agent').exists()).toBe(false)
  })

  it('renders nothing while the agent has not resolved a name yet', async () => {
    mockGetAgentByAssetApi.mockResolvedValue(null)
    const wrapper = mountCard({ resource: { id: 1, origin: 'agent' } })
    await flushPromises()
    expect(wrapper.find('.apv2-agent').exists()).toBe(false)
  })

  it('renders once the agent resolves with a name', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1', agentVersion: '2.3' })
    const wrapper = mountCard({ resource: { id: 1, origin: 'agent' } })
    await flushPromises()
    expect(wrapper.find('.apv2-agent').exists()).toBe(true)
    expect(wrapper.text()).toContain('Agent-1')
  })

  it('also treats a non-not_applicable agentActiveStatus as having an agent', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-2' })
    const wrapper = mountCard({ resource: { id: 1, agentActiveStatus: 'active' } })
    await flushPromises()
    expect(wrapper.find('.apv2-agent').exists()).toBe(true)
  })

  it('shows a green status dot for an active agent and yellow for inactive', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1' })
    const active = mountCard({ resource: { id: 1, origin: 'agent', agentActiveStatus: 'active' } })
    await flushPromises()
    expect(active.findComponent({ name: 'FlotoDot' }).props('bg')).toBe('#6bda7b')

    const inactive = mountCard({
      resource: { id: 2, origin: 'agent', agentActiveStatus: 'not_active' },
    })
    await flushPromises()
    expect(inactive.findComponent({ name: 'FlotoDot' }).props('bg')).toBe('#ffe000')
  })

  it('omits the status dot for an unrecognised status', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1' })
    const wrapper = mountCard({
      resource: { id: 1, origin: 'agent', agentActiveStatus: 'unknown' },
    })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoDot' }).exists()).toBe(false)
  })

  it('prefixes a bare version number with v', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1', agentVersion: '5.1' })
    const wrapper = mountCard({ resource: { id: 1, origin: 'agent' } })
    await flushPromises()
    expect(wrapper.text()).toContain('v5.1')
  })

  it('keeps an already-prefixed version as-is', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1', agentVersion: 'v5.1' })
    const wrapper = mountCard({ resource: { id: 1, origin: 'agent' } })
    await flushPromises()
    expect(wrapper.text()).toContain('v5.1')
    expect(wrapper.text()).not.toContain('vv5.1')
  })

  it('falls back to --- in the last-synced label when there is no timestamp', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1' })
    const wrapper = mountCard({ resource: { id: 1, origin: 'agent' } })
    await flushPromises()
    expect(wrapper.text()).toContain('Last synced ---')
  })

  it('hides ScanNow when disabled', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1' })
    const wrapper = mountCard({ resource: { id: 1, origin: 'agent' }, disabled: true })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'ScanNow' }).exists()).toBe(false)
  })

  it('renders ScanNow as-button with the resource wired through when enabled', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1' })
    const updateApi = vi.fn()
    const resource = { id: 7, origin: 'agent' }
    const wrapper = mountCard({ resource, updateApi, moduleName: 'cmdb' })
    await flushPromises()
    const scanNow = wrapper.findComponent({ name: 'ScanNow' })
    expect(scanNow.props('asButton')).toBe(true)
    expect(scanNow.props('resourceId')).toBe(7)
    expect(scanNow.props('moduleName')).toBe('cmdb')
    expect(scanNow.props('asset')).toEqual(resource)
    expect(scanNow.props('updateApi')).toBe(updateApi)
  })

  it('clears the resolved agent and re-fetches when the resource id changes', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1' })
    const wrapper = mountCard({ resource: { id: 1, origin: 'agent' } })
    await flushPromises()
    expect(wrapper.text()).toContain('Agent-1')

    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-2' })
    await wrapper.setProps({ resource: { id: 2, origin: 'agent' } })
    await flushPromises()
    expect(mockGetAgentByAssetApi).toHaveBeenCalledWith(2)
    expect(wrapper.text()).toContain('Agent-2')
  })

  // The default MTooltip stub drops the trigger slot, hiding the name itself.
  it('shows the agent name and last-synced text in a tooltip trigger with the full text on hover', async () => {
    mockGetAgentByAssetApi.mockResolvedValue({ name: 'Agent-1' })
    const wrapper = mount(AgentInfoCard, {
      props: {
        resource: { id: 1, origin: 'agent' },
        moduleName: 'asset_hardware',
        updateApi: vi.fn(),
      },
      global: {
        stubs: {
          FlotoDot: FlotoDotStub,
          MTooltip: {
            template:
              '<div class="tip"><slot name="trigger" /><em class="tip-body"><slot /></em></div>',
          },
        },
      },
    })
    await flushPromises()
    const tips = wrapper.findAll('.tip')
    expect(tips).toHaveLength(2)
    expect(tips[0].find('.truncate').text()).toBe('Agent-1')
    expect(tips[0].find('.tip-body').text()).toBe('Agent-1')
    expect(tips[1].find('.truncate').text()).toBe('Last synced ---')
    expect(tips[1].find('.tip-body').text()).toBe('Last synced ---')
  })
})
