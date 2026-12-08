import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

const mockGetUsedByOrLocationApi = vi.fn().mockResolvedValue({ items: [] })
vi.mock('../../asset-api', () => ({
  getUsedByOrLocationApi: (...args) => mockGetUsedByOrLocationApi(...args),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['asset', 'cmdb'] },
  }),
}))

vi.mock('@/constants', () => ({
  default: { CMDB: 'cmdb', ASSET: 'asset', ASSET_HARDWARE: 'asset_hardware' },
}))

vi.mock('@/filters/datetime', () => ({
  default: (v) => `formatted:${v}`,
}))

import LocationHistoryDrawer from '../../components/action-menu-items/location-history-drawer.vue'

describe('LocationHistoryDrawer', () => {
  let wrapper

  const defaultProps = {
    asset: { id: 15, name: 'TestAsset', ciName: 'CI-Test' },
    moduleName: 'asset_hardware',
    show: false,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(LocationHistoryDrawer, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders FlotoDrawer', () => {
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('defines 4 table columns', () => {
    expect(wrapper.vm.tableColumns.length).toBe(4)
  })

  it('has correct column keys', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['value', 'startTime', 'endTime', 'duration'])
  })

  it('calls getUsedByOrLocationApi with location filter', async () => {
    await wrapper.vm.getLocationHistory(10, 0)
    expect(mockGetUsedByOrLocationApi).toHaveBeenCalled()
    const call = mockGetUsedByOrLocationApi.mock.calls[0]
    expect(call[0].type).toBe('location')
    expect(call[0].ids).toBe(15)
  })

  it('uses moduleNames for CMDB or asset_hardware', async () => {
    await wrapper.vm.getLocationHistory(10, 0)
    const filter = mockGetUsedByOrLocationApi.mock.calls[0][0]
    expect(filter.moduleNames).toBeDefined()
  })

  it('uses moduleName for other module types', async () => {
    wrapper = createWrapper({ moduleName: 'asset_software' })
    await wrapper.vm.getLocationHistory(10, 0)
    const filter = mockGetUsedByOrLocationApi.mock.calls[0][0]
    expect(filter.moduleName).toBe('asset_software')
  })

  it('emits update:show false on hideDrawer', () => {
    wrapper.vm.hideDrawer()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('syncs showDrawer from show prop', async () => {
    wrapper = createWrapper({ show: true })
    expect(wrapper.vm.showDrawer).toBe(true)
  })

  it('triggerAction emits trigger and shows drawer after timeout', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showDrawer).toBe(true)
    vi.useRealTimers()
  })
})
