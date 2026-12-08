import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getDiscoveryProgressHistoryApi, discoveryProgressHistoryMap } = vi.hoisted(() => ({
  getDiscoveryProgressHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  discoveryProgressHistoryMap: vi.fn(() => [
    { type: 'assetsCount', isQualified: true, title: 'Assets', totalParamName: 't', failParamName: 'f', successParamName: 's' },
    { type: 'pingableAssetsCount', isQualified: false, title: 'Ping' },
  ]),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k, params) => (params ? `${k}:${JSON.stringify(params)}` : k), tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/constants', () => ({
  default: { CLOUD_NETWORK: 'cloud_network', CREDENTIAL_BASED: 'credential_based', ASSET: 'asset', CMDB: 'cmdb' },
}))
vi.mock('@/modules/asset-management/api/discovery-progress-api', () => ({
  getDiscoveryProgressHistoryApi,
}))
vi.mock('@/modules/asset-management/helpers/discovery-progress-history-map', () => ({
  discoveryProgressHistoryMap,
}))
vi.mock('@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue', () => ({
  default: { name: 'BoxNode', template: '<div />' },
}))
vi.mock('../../../../components/discovery-component/discovery-service/count-box-node.vue', () => ({
  default: { name: 'CountBoxNode', template: '<div />' },
}))

import ProgressHistory from '../../../../components/discovery-component/discovery-service/progress-history.vue'

const mountIt = (props = {}) =>
  shallowMount(ProgressHistory, {
    props: { item: {}, assetCiTitle: 'Asset', ...props },
    global: { plugins: [createPinia()] },
  })

describe('ProgressHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    discoveryProgressHistoryMap.mockReturnValue([
      { type: 'assetsCount', isQualified: true, title: 'Assets', totalParamName: 't', failParamName: 'f', successParamName: 's' },
      { type: 'pingableAssetsCount', isQualified: false, title: 'Ping' },
    ])
    getDiscoveryProgressHistoryApi.mockResolvedValue({ items: [], total: 0 })
  })

  it('renders without errors', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('searchTerm starts empty', () => {
    expect(mountIt().vm.searchTerm).toBe('')
  })

  it('activeNode defaults to type=assetsCount', () => {
    expect(mountIt().vm.activeNode).toEqual({ type: 'assetsCount', status: undefined })
  })

  it('discoveryProgressHistoryFilteredMap excludes nodes with isQualified=false', () => {
    expect(mountIt().vm.discoveryProgressHistoryFilteredMap).toHaveLength(1)
    expect(mountIt().vm.discoveryProgressHistoryFilteredMap[0].type).toBe('assetsCount')
  })

  it('handleSelect updates activeNode and calls listRef.refresh', () => {
    const wrapper = mountIt()
    const refreshFn = vi.fn()
    wrapper.vm.listRef = { refresh: refreshFn }
    wrapper.vm.handleSelect({ type: 'pingableAssetsCount', status: 'true' })
    expect(wrapper.vm.activeNode).toEqual({ type: 'pingableAssetsCount', status: 'true' })
    expect(refreshFn).toHaveBeenCalled()
  })

  it('getDiscoveryProgressHistory calls API with cloud asset name when networkScanType=cloud_network', async () => {
    const wrapper = mountIt({ item: { id: 1, networkScanType: 'cloud_network' } })
    wrapper.vm.searchTerm = 'foo'
    await wrapper.vm.getDiscoveryProgressHistory(10, 0)
    expect(getDiscoveryProgressHistoryApi).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ cloudAssetName: 'foo' }),
      10,
      0
    )
  })

  it('getDiscoveryProgressHistory uses ipAddress for non-cloud network types', async () => {
    const wrapper = mountIt({ item: { id: 2, networkScanType: 'sccm_network' } })
    wrapper.vm.searchTerm = '10.0.0.1'
    await wrapper.vm.getDiscoveryProgressHistory(5, 0)
    expect(getDiscoveryProgressHistoryApi).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ ipAddress: '10.0.0.1' }),
      5,
      0
    )
  })

  it('getDiscoveryProgressHistory returns Promise.resolve() when item.id missing', async () => {
    const wrapper = mountIt({ item: {} })
    const result = await wrapper.vm.getDiscoveryProgressHistory(10, 0)
    expect(getDiscoveryProgressHistoryApi).not.toHaveBeenCalled()
    expect(result).toBeUndefined()
  })

  it('builds tableColumns including "name" column for chrome_os_network', () => {
    const wrapper = mountIt({ item: { networkScanType: 'chrome_os_network' } })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).not.toContain('ipAddress')
  })

  it('builds tableColumns with cloudAssetName + awsServiceType for cloud_network/aws', () => {
    const wrapper = mountIt({ item: { networkScanType: 'cloud_network', cloudType: 'aws' } })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('cloudAssetName')
    expect(keys).toContain('awsServiceType')
  })

  it('builds tableColumns with cloudAssetName + azureServiceType for cloud_network/azure', () => {
    const wrapper = mountIt({ item: { networkScanType: 'cloud_network', cloudType: 'azure' } })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('azureServiceType')
  })

  it('builds tableColumns with resourceId for sccm_network', () => {
    const wrapper = mountIt({ item: { networkScanType: 'sccm_network' } })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('resourceId')
    expect(keys).not.toContain('ping')
  })

  it('default network type table columns include ipAddress and ping', () => {
    const wrapper = mountIt({ item: { networkScanType: 'network' } })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('ipAddress')
    expect(keys).toContain('ping')
    expect(keys).toContain('discovered')
    expect(keys).toContain('errorLog')
  })
})
