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
vi.mock('@modules/asset/asset-api', () => ({
  getUsedByOrLocationApi: (...args) => mockGetUsedByOrLocationApi(...args),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['asset', 'asset_hardware', 'cmdb'] },
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => val,
}))

vi.mock('@components/conversation/components/conversation-view-drawer.vue', () => ({
  default: { name: 'ConversationViewDrawer', template: '<div />', props: ['conversationId'] },
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    ASSET: 'asset',
  },
}))

import UsedByHistoryDrawer from '../../components/action-menu-items/used-by-history-drawer.vue'

describe('UsedByHistoryDrawer', () => {
  let wrapper

  const defaultProps = {
    asset: { id: 101, name: 'Test Asset', ciName: 'Test CI' },
    moduleName: 'asset_hardware',
    show: false,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(UsedByHistoryDrawer, {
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

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('UsedByHistoryDrawer')
  })

  it('renders FlotoDrawer', () => {
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('showDrawer is false initially', () => {
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('hideDrawer emits update:show false', () => {
    wrapper.vm.hideDrawer()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('triggerAction emits trigger and shows drawer after timeout', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showDrawer).toBe(true)
    vi.useRealTimers()
  })

  it('tableColumns returns correct keys', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'value',
      'startTime',
      'endTime',
      'approvalRequestDate',
      'approvalResponseDate',
      'approvalEndDate',
      'approvalStatus',
      'duration',
      'remarks',
    ])
  })

  it('hasAssetModule computed returns true when asset module available', () => {
    expect(wrapper.vm.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule computed returns true when cmdb module available', () => {
    expect(wrapper.vm.hasCmdbModule).toBe(true)
  })

  it('getUsedByHistory calls getUsedByOrLocationApi with correct filter for asset_hardware', async () => {
    await wrapper.vm.getUsedByHistory(10, 0)
    expect(mockGetUsedByOrLocationApi).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'used_by', ids: 101 }),
      10,
      0
    )
  })

  it('getUsedByHistory adds moduleNames for asset_hardware module', async () => {
    await wrapper.vm.getUsedByHistory(10, 0)
    const callArg = mockGetUsedByOrLocationApi.mock.calls[0][0]
    expect(callArg.moduleNames).toContain('cmdb')
    expect(callArg.moduleNames).toContain('asset_hardware')
  })

  it('getUsedByHistory adds single moduleName for non-hardware module', async () => {
    wrapper = createWrapper({ moduleName: 'asset_software', asset: { id: 200, name: 'Soft' } })
    await wrapper.vm.getUsedByHistory(10, 0)
    const callArg = mockGetUsedByOrLocationApi.mock.calls[0][0]
    expect(callArg.moduleName).toBe('asset_software')
    expect(callArg.moduleNames).toBeUndefined()
  })

  it('getUsedByHistory adds moduleNames for cmdb module', async () => {
    wrapper = createWrapper({ moduleName: 'cmdb', asset: { id: 300, ciName: 'CI' } })
    await wrapper.vm.getUsedByHistory(10, 0)
    const callArg = mockGetUsedByOrLocationApi.mock.calls[0][0]
    expect(callArg.moduleNames).toBeDefined()
  })

  it('emits update:show false when FlotoDrawer emits hide', async () => {
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    await drawer.vm.$emit('hide')
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })
})
