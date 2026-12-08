import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'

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

const mockSearchAssetInstallationApi = vi.fn()

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetInstallationApi: (...args) => mockSearchAssetInstallationApi(...args),
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    props: [
      'disabled',
      'moduleName',
      'fetchFn',
      'searchable',
      'showNoData',
      'hasActions',
      'noHeight',
    ],
    template:
      '<div class="asset-selection-list"><slot name="search-selector" /><slot name="no-data" /></div>',
  },
}))

vi.mock('@constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
  },
}))
vi.mock('@/components/export/detail-tab-download-button.vue', () => ({
  default: {
    name: 'DetailTabDownloadButton',
    props: ['parentModel', 'detailTab', 'resource', 'tabLabel'],
    template: '<div />',
  },
}))

import InstallationTab from '../../components/installation-tab.vue'

describe('InstallationTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchAssetInstallationApi.mockResolvedValue({ items: [], totalCount: 0 })
  })

  const wrap = (overrides = {}) =>
    shallowMount(InstallationTab, {
      props: {
        resourceId: 42,
        resource: { id: 42, displayName: 'Chrome' },
        ...overrides,
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders AssetSelectionList component', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.exists()).toBe(true)
  })

  it('supplies the detail empty state for an asset with no installations', () => {
    // Full mount: a shallow stub of the list never renders its named slots.
    const empty = mount(InstallationTab, { props: { resourceId: 42 } }).findComponent({
      name: 'DetailEmptyState',
    })
    expect(empty.exists()).toBe(true)
    expect(empty.props('title')).toBe('no_installations_found')
  })

  it('passes asset_hardware as moduleName to AssetSelectionList', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('moduleName')).toBe('asset_hardware')
  })

  it('passes disabled prop to AssetSelectionList', () => {
    const wrapper = wrap({ disabled: true })
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('disabled')).toBe(true)
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('disabled')).toBe(false)
  })

  it('passes searchable prop', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    // Boolean attribute without value is passed as empty string in shallowMount
    expect(list.attributes('searchable')).toBeDefined()
  })

  it('passes showNoData as true', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('showNoData')).toBe(true)
  })

  it('passes hasActions as false', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('hasActions')).toBe(false)
  })

  it('calls searchAssetInstallationApi through fetchFn', async () => {
    const wrapper = wrap({ resourceId: 99 })
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    const fetchFn = list.props('fetchFn')

    const criterias = { search: 'test' }
    await fetchFn(null, criterias, 10, 0)

    expect(mockSearchAssetInstallationApi).toHaveBeenCalledWith(99, criterias, 10, 0)
  })

  it('passes resourceId to API call through fetchFn', async () => {
    const wrapper = wrap({ resourceId: 123 })
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    const fetchFn = list.props('fetchFn')

    await fetchFn(null, {}, 20, 5)

    expect(mockSearchAssetInstallationApi).toHaveBeenCalledWith(123, {}, 20, 5)
  })

  it('has inheritAttrs set to false', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.inheritAttrs).toBe(false)
  })
  describe('detail-tab download button', () => {
    const downloadBtn = (wrapper) => wrapper.findComponent({ name: 'DetailTabDownloadButton' })

    const wrapDeep = (overrides = {}) =>
      shallowMount(InstallationTab, {
        props: {
          resourceId: 42,
          resource: { id: 42, displayName: 'Chrome' },
          ...overrides,
        },
        global: { stubs: { AssetSelectionList: false } },
      })

    const resolveFetch = async (wrapper, items, criterias = {}) => {
      mockSearchAssetInstallationApi.mockResolvedValue({ items, totalCount: items.length })
      const list = wrapper.findComponent({ name: 'AssetSelectionList' })
      const result = await list.props('fetchFn')(null, criterias, 10, 0)
      await wrapper.vm.$nextTick()
      return result
    }

    it('is hidden until the first fetch resolves rows', () => {
      expect(downloadBtn(wrapDeep()).exists()).toBe(false)
    })

    it('is shown with the software-asset installation tab key once rows exist', async () => {
      const wrapper = wrapDeep()
      await resolveFetch(wrapper, [{ id: 1 }])
      const btn = downloadBtn(wrapper)
      expect(btn.exists()).toBe(true)
      expect(btn.props('parentModel')).toBe('asset_software')
      expect(btn.props('detailTab')).toBe('sw_asset_installation')
      expect(btn.props('tabLabel')).toBe('installation')
      expect(btn.props('resource')).toEqual({ id: 42, displayName: 'Chrome' })
    })

    it('stays hidden when the tab is empty', async () => {
      const wrapper = wrapDeep()
      await resolveFetch(wrapper, [])
      expect(downloadBtn(wrapper).exists()).toBe(false)
    })

    it('stays visible when an in-tab search matches nothing', async () => {
      const wrapper = wrapDeep()
      await resolveFetch(wrapper, [{ id: 1 }])
      expect(downloadBtn(wrapper).exists()).toBe(true)
      await resolveFetch(wrapper, [], { quals: [{ paramName: 'name' }] })
      expect(downloadBtn(wrapper).exists()).toBe(true)
    })

    it('returns the list payload unchanged', async () => {
      const wrapper = wrapDeep()
      const result = await resolveFetch(wrapper, [{ id: 7 }])
      expect(result).toEqual({ items: [{ id: 7 }], totalCount: 1 })
    })
  })
})
