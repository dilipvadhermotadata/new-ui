import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

const mockGetRdpHistoryApi = vi.fn().mockResolvedValue({ items: [] })
vi.mock('../../asset-api', () => ({
  getRdpHistoryApi: (...args) => mockGetRdpHistoryApi(...args),
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => val,
}))

import RdpHistory from '../../components/action-menu-items/rdp-history.vue'

describe('RdpHistory', () => {
  let wrapper

  const defaultProps = {
    resourceId: 101,
    asset: { id: 101, name: 'Test Asset' },
    show: false,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(RdpHistory, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDrawer', () => {
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('renders FlotoDrawer with content', () => {
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('renders FlotoDrawer when show is true', () => {
    wrapper = createWrapper({ show: true })
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('calls getRdpHistoryApi in getRdpHistory with asset name', async () => {
    mockGetRdpHistoryApi.mockResolvedValue({ items: [] })
    await wrapper.vm.getRdpHistory(10, 0)
    expect(mockGetRdpHistoryApi).toHaveBeenCalledWith(10, 0, { asset_name: 'Test Asset' })
  })

  it('emits update:show false on hideDrawer', () => {
    wrapper.vm.hideDrawer()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('has correct tableColumns keys', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['rdpUserIds', 'startTime', 'endTime', 'reason', 'duration'])
  })

  it('sets showDrawer to true after triggerAction timeout', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showDrawer).toBe(true)
    vi.useRealTimers()
  })
})
