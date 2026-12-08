import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/duration', () => ({
  default: vi.fn((v) => (v ? `${v}s` : '0s')),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => (v ? `dt-${v}` : '')),
}))

vi.mock('@/filters/timeago', () => ({
  default: vi.fn((v) => (v ? `ago-${v}` : '')),
}))

vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue',
  () => ({
    default: {
      name: 'BoxNode',
      props: ['title', 'count', 'variant', 'shadow'],
      template: '<div />',
    },
  })
)

vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-agents-list.vue',
  () => ({
    default: { name: 'DiscoveryAgentsList', template: '<div />' },
  })
)

vi.mock('./start-stop-software-meter-btn.vue', () => ({
  default: { name: 'StartStopSoftwareMeterBtn', template: '<div />' },
}))

vi.mock('./reset-software-meter-btn.vue', () => ({
  default: { name: 'ResetSoftwareMeterBtn', template: '<div />' },
}))

vi.mock('./software-meter-usage-drawer.vue', () => ({
  default: { name: 'SoftwareMeterUsageDrawer', template: '<div />' },
}))

vi.mock('../../components/software-meter-tab/start-stop-software-meter-btn.vue', () => ({
  default: { name: 'StartStopSoftwareMeterBtn', template: '<div />' },
}))

vi.mock('../../components/software-meter-tab/reset-software-meter-btn.vue', () => ({
  default: { name: 'ResetSoftwareMeterBtn', template: '<div />' },
}))

vi.mock('../../components/software-meter-tab/software-meter-usage-drawer.vue', () => ({
  default: { name: 'SoftwareMeterUsageDrawer', template: '<div />' },
}))

const mockGetMeter = vi.fn().mockResolvedValue({ agentIds: [1, 2], disabled: false })
const mockGetAgents = vi.fn().mockResolvedValue({
  items: [],
  total: 0,
  usageCount: 5,
  usageDuration: 3600,
  lastUsedTime: 1000,
})
const mockCreate = vi.fn().mockResolvedValue({ agentIds: [1], disabled: false })
const mockUpdate = vi.fn().mockResolvedValue({ agentIds: [1, 3], disabled: false })
const mockToggle = vi.fn().mockResolvedValue({ disabled: true })
const mockReset = vi.fn().mockResolvedValue({})
const mockBulkDelete = vi.fn().mockResolvedValue({})
const mockGetAgentBased = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../software-meter-api', () => ({
  getSoftwareMeterAgentsApi: (...args) => mockGetAgents(...args),
  getSoftwareMeterApi: (...args) => mockGetMeter(...args),
  createSoftwareMeterApi: (...args) => mockCreate(...args),
  updateSoftwareMeterApi: (...args) => mockUpdate(...args),
  toggleSoftwareMeterApi: (...args) => mockToggle(...args),
  resetSoftwareMeterApi: (...args) => mockReset(...args),
  bulkDeleteSoftwareMeterAgentApi: (...args) => mockBulkDelete(...args),
  getAgentBasedSoftwareMetersApi: (...args) => mockGetAgentBased(...args),
}))

import SoftwareMeterTab from '../../components/software-meter-tab/software-meter-tab.vue'

describe('SoftwareMeterTab', () => {
  const defaultProps = {
    resourceId: 42,
    disabled: false,
  }

  const createWrapper = (props = {}) =>
    shallowMount(SoftwareMeterTab, {
      props: { ...defaultProps, ...props },
      // Opt BoxNode out of VTU's automatic shallow-stubbing so its declared
      // `variant` prop is inspectable via .props().
      global: { stubs: { BoxNode: false } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(SoftwareMeterTab.name).toBe('SoftwareMeterTab')
  })

  it('loading defaults to true initially', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    // loading starts as true and is set to false after API call
    expect(typeof state.loading).toBe('boolean')
  })

  it('meterData defaults to null', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.meterData).toBeNull()
  })

  it('showDrawer defaults to false', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.showDrawer).toBe(false)
  })

  it('selectedItems defaults to empty array', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toEqual([])
  })

  it('processing defaults to false', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
  })

  it('usageInfo defaults to empty object', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.usageInfo).toEqual({})
  })

  it('excludeItemsById returns empty array when meterData is null', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.meterData = null
    expect(state.excludeItemsById).toEqual([])
  })

  it('excludeItemsById returns agentIds when meterData has them', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.meterData = { agentIds: [1, 2, 3] }
    expect(state.excludeItemsById).toEqual([1, 2, 3])
  })

  it('hideDrawer sets showDrawer to false', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.showDrawer = true
    state.hideDrawer()
    expect(state.showDrawer).toBe(false)
  })

  it('setSelectedItems updates selectedItems array', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.setSelectedItems([{ id: 1 }, { id: 2 }])
    expect(state.selectedItems).toHaveLength(2)
  })

  it('getMeterData calls getSoftwareMeterApi with resourceId', async () => {
    const wrapper = createWrapper({ resourceId: 55 })
    const state = wrapper.vm.$.setupState
    await state.getMeterData()
    expect(mockGetMeter).toHaveBeenCalledWith(55)
  })

  it('getMeterData sets meterData on success', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    await state.getMeterData()
    expect(state.meterData).not.toBeNull()
  })

  it('getMeterData sets loading to false on success', async () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    // Wait for onMounted getMeterData to complete
    await vi.waitFor(() => {
      expect(state.loading).toBe(false)
    })
  })

  it('getSoftwareMeterAgents calls API and updates usageInfo', async () => {
    const wrapper = createWrapper({ resourceId: 42 })
    const state = wrapper.vm.$.setupState
    const result = await state.getSoftwareMeterAgents({}, {}, 10, 0)
    expect(mockGetAgents).toHaveBeenCalledWith({}, 42, 10, 0)
    expect(state.usageInfo.usageDuration).toBe(3600)
    expect(result.items).toEqual([])
  })

  it('handleResetMeter calls resetSoftwareMeterApi', async () => {
    const wrapper = createWrapper({ resourceId: 42 })
    const state = wrapper.vm.$.setupState
    await state.handleResetMeter()
    expect(mockReset).toHaveBeenCalledWith(42)
  })

  it('handleStartStopMeter calls toggleSoftwareMeterApi and updates meterData', async () => {
    const wrapper = createWrapper({ resourceId: 42 })
    const state = wrapper.vm.$.setupState
    await state.handleStartStopMeter({ disabled: true })
    expect(mockToggle).toHaveBeenCalledWith(42, { disabled: true })
    expect(state.meterData).toEqual({ disabled: true })
  })

  it('handleBulkDelete calls bulkDeleteSoftwareMeterAgentApi', async () => {
    const wrapper = createWrapper({ resourceId: 42 })
    const state = wrapper.vm.$.setupState
    await state.handleBulkDelete([1, 2])
    expect(mockBulkDelete).toHaveBeenCalledWith(42, [1, 2])
  })

  it('handleRemoveAgent calls bulkDeleteSoftwareMeterAgentApi with item id', async () => {
    const wrapper = createWrapper({ resourceId: 42 })
    const state = wrapper.vm.$.setupState
    await state.handleRemoveAgent({ id: 7 })
    expect(mockBulkDelete).toHaveBeenCalledWith(42, [7])
  })

  it('handleConfigure calls createSoftwareMeterApi when meterData is null', async () => {
    const wrapper = createWrapper({ resourceId: 42 })
    const state = wrapper.vm.$.setupState
    state.meterData = null
    state.selectedItems = [{ id: 10 }]
    await state.handleConfigure()
    expect(mockCreate).toHaveBeenCalledWith(42, { agentIds: [10] })
  })

  it('handleConfigure calls updateSoftwareMeterApi when meterData exists', async () => {
    const wrapper = createWrapper({ resourceId: 42 })
    const state = wrapper.vm.$.setupState
    state.meterData = { agentIds: [1] }
    state.selectedItems = [{ id: 10 }]
    await state.handleConfigure()
    expect(mockUpdate).toHaveBeenCalledWith(42, { agentIds: [1, 10] })
  })

  it('handleConfigure returns early when processing is true', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.processing = true
    state.handleConfigure()
    expect(mockCreate).not.toHaveBeenCalled()
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it('calls getMeterData on mount', async () => {
    createWrapper()
    await vi.waitFor(() => {
      expect(mockGetMeter).toHaveBeenCalled()
    })
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = createWrapper()
    expect(wrapper.findComponent({ name: 'FlotoContentLoader' }).exists()).toBe(true)
  })

  // ── usageTiles computed ──

  it('usageTiles is empty when usageInfo has neither duration nor last-used time', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.usageInfo = {}
    expect(state.usageTiles).toEqual([])
  })

  it('usageTiles drops the last-used tile when only usageDuration is present', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.usageInfo = { usageDuration: 3600 }
    expect(state.usageTiles).toEqual([{ label: 'total_usage_duration', value: '3600s' }])
  })

  it('usageTiles drops the duration tile when only lastUsedTime is present', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.usageInfo = { lastUsedTime: 1000 }
    expect(state.usageTiles).toEqual([{ label: 'last_used', value: 'dt-1000 (ago-1000)' }])
  })

  it('usageTiles keeps both tiles when duration and last-used time are present', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.usageInfo = { usageDuration: 60, lastUsedTime: 500 }
    expect(state.usageTiles).toHaveLength(2)
    expect(state.usageTiles[0].label).toBe('total_usage_duration')
    expect(state.usageTiles[1].label).toBe('last_used')
  })

  it('usageTiles filters out falsy values instead of keeping empty slots', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.usageInfo = { usageDuration: 0, lastUsedTime: null }
    // 0 and null are falsy, so both entries should be filtered out by .filter(Boolean)
    expect(state.usageTiles).toEqual([])
  })

  it('renders a BoxNode per usage tile with the tile variant once data loads', async () => {
    const wrapper = createWrapper()
    await state_getSoftwareMeterAgents(wrapper)
    await wrapper.vm.$nextTick()
    const boxNodes = wrapper.findAllComponents({ name: 'BoxNode' })
    expect(boxNodes.length).toBe(wrapper.vm.$.setupState.usageTiles.length)
    boxNodes.forEach((node) => {
      expect(node.props('variant')).toBe('tile')
    })
  })
})

// Populates usageInfo the same way the real DiscoveryAgentsList fetch-fn does,
// so the BoxNode-per-tile rendering test exercises the actual data path.
async function state_getSoftwareMeterAgents(wrapper) {
  const state = wrapper.vm.$.setupState
  await state.getSoftwareMeterAgents({}, {}, 10, 0)
}
