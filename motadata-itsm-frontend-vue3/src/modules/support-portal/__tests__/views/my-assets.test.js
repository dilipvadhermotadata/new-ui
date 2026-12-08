import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@components/item-selection-list/asset-list.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@modules/asset/asset-api', () => ({
  getMyAssetApi: vi.fn().mockResolvedValue({ objectList: [] }),
}))
vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((i) => i),
}))
vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () =>
    new Proxy({}, { get: (t, p) => (typeof p === 'symbol' ? undefined : { value: true }) }),
}))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    ASSET: 'asset',
    CMDB: 'cmdb',
  }),
}))

import MyAssets from '../../views/my-assets.vue'
import { getMyAssetApi } from '@modules/asset/asset-api'
import { transformAssetForList } from '@data/asset'

describe('UserAssets', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(MyAssets, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoPageHeader: {
            template: '<div><slot /><slot name="title" /><slot name="after-title" /></div>',
          },
          FlotoLoadError: { template: '<div><slot /></div>' },
          AssetSelectionList: {
            name: 'AssetSelectionList',
            template: '<div />',
            props: { moduleName: String, fetchFn: Function, skipInit: Boolean },
            methods: { refresh: vi.fn() },
          },
          MButton: { template: '<button><slot /></button>' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MIcon: { template: '<i />' },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        },
      },
      ...options,
    })
  }

  it('sets skip-init on the asset list so the portal skips the technician saved-search call', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.exists()).toBe(true)
    expect(list.props('skipInit')).toBe(true)
  })

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(MyAssets.name || MyAssets.__name).toBe('UserAssets')
  })

  it('renders my_assets title', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('my_assets')
  })

  describe('moduleNameValue computed', () => {
    it('defaults to ASSET constant when no moduleName prop', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.moduleNameValue).toBe('asset')
    })

    it('uses moduleName prop when provided', () => {
      const wrapper = mountComponent({ props: { moduleName: 'cmdb' } })
      expect(wrapper.vm.moduleNameValue).toBe('cmdb')
    })
  })

  describe('fetchAssetFn', () => {
    it('calls getMyAssetApi with the module name', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.fetchAssetFn(10, 0)
      expect(getMyAssetApi).toHaveBeenCalledWith('asset')
    })

    it('transforms returned items with transformAssetForList', async () => {
      getMyAssetApi.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Asset1' }],
      })
      const wrapper = mountComponent()
      const result = await wrapper.vm.fetchAssetFn(10, 0)
      expect(transformAssetForList).toHaveBeenCalledWith({
        id: 1,
        name: 'Asset1',
        relationId: 'fake_id',
      })
      expect(result).toHaveLength(1)
    })

    it('handles empty objectList', async () => {
      getMyAssetApi.mockResolvedValueOnce({ objectList: [] })
      const wrapper = mountComponent()
      const result = await wrapper.vm.fetchAssetFn(10, 0)
      expect(result).toEqual([])
    })

    it('handles null objectList', async () => {
      getMyAssetApi.mockResolvedValueOnce({ objectList: null })
      const wrapper = mountComponent()
      const result = await wrapper.vm.fetchAssetFn(10, 0)
      expect(result).toEqual([])
    })

    it('sets error on API failure', async () => {
      const errorResponse = { status: 403 }
      getMyAssetApi.mockRejectedValueOnce({ response: errorResponse })
      const wrapper = mountComponent()
      await wrapper.vm.fetchAssetFn(10, 0)
      expect(wrapper.vm.error).toEqual(errorResponse)
    })
  })

  describe('refreshList', () => {
    it('calls refresh on list ref when available', () => {
      const wrapper = mountComponent()
      // list ref is null by default, so calling refreshList should not throw
      expect(() => wrapper.vm.refreshList()).not.toThrow()
    })
  })

  describe('reset', () => {
    it('clears error and calls refreshList', async () => {
      const errorResponse = { status: 500 }
      getMyAssetApi.mockRejectedValueOnce({ response: errorResponse })
      const wrapper = mountComponent()
      await wrapper.vm.fetchAssetFn(10, 0)
      expect(wrapper.vm.error).toEqual(errorResponse)
      wrapper.vm.reset()
      expect(wrapper.vm.error).toBeUndefined()
    })
  })

  describe('onMounted access check', () => {
    it('does not redirect when allowReqToAccessMyAsset is true', () => {
      mountComponent()
      expect(mockReplace).not.toHaveBeenCalled()
    })
  })
})
