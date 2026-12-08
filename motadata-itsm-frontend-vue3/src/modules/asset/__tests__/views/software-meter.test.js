import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── Mock i18n ──
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// ── Mock constants ──
vi.mock('@/constants', () => ({
  default: {
    ASSET_SOFTWARE: 'asset_software',
  },
}))

// ── Mock stores ──
const mockFetchAssetStatus = vi.fn().mockResolvedValue(undefined)
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    fetchAssetStatus: mockFetchAssetStatus,
  }),
}))

// ── Mock APIs ──
const mockAgentSearchByQaul = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockRemoveSoftwareMeterApi = vi.fn().mockResolvedValue({})
vi.mock('@/modules/asset/software-meter-api', () => ({
  agentSearchByQaul: (...args) => mockAgentSearchByQaul(...args),
  removeSoftwareMeterApi: (...args) => mockRemoveSoftwareMeterApi(...args),
}))

// ── Mock child components ──
vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    template: '<div class="asset-selection-list-stub"><slot name="action" :item="{ id: 1 }" :stickAction="() => {}" :unstickAction="() => {}" /></div>',
    props: ['moduleName', 'fetchFn', 'searchable', 'showNoData', 'scrollable', 'hasActions', 'linkable', 'sortable'],
  },
}))

vi.mock('@/modules/asset/components/software-meter-tab/software-meter-tab.vue', () => ({
  default: {
    name: 'SoftwareMeterTab',
    template: '<div class="software-meter-tab-stub" />',
    props: ['resourceId', 'disabled'],
  },
}))

import SoftwareMeterView from '../../views/software-meter.vue'

describe('Asset Software Meter View (views/software-meter.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (options = {}) =>
    shallowMount(SoftwareMeterView, {
      global: {
        plugins: [createPinia()],
        stubs: {
          // Override FlotoPageHeader stub to render named title slot
          FlotoPageHeader: {
            name: 'FlotoPageHeader',
            template: '<div class="stub-FlotoPageHeader"><slot name="title" /></div>',
            props: ['usePadding'],
          },
          FlotoDeleteBtn: { template: '<div />' },
        },
      },
      ...options,
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoPageHeader with software_meter title', () => {
    const wrapper = mountComponent()
    const header = wrapper.find('.stub-FlotoPageHeader')
    expect(header.exists()).toBe(true)
    // FlotoPageHeader is a global stub that renders its default slot
    // The title is passed via a named slot, so check the rendered HTML
    expect(wrapper.html()).toContain('software_meter')
  })

  it('renders AssetSelectionList component', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.exists()).toBe(true)
  })

  it('passes ASSET_SOFTWARE as moduleName to AssetSelectionList', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('moduleName')).toBe('asset_software')
  })

  it('passes correct attributes to AssetSelectionList', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    // shallowMount stubs the component and passes bindings as attributes
    // :searchable="false" becomes searchable="false"
    expect(list.attributes('searchable')).toBe('false')
    // Boolean HTML-style attributes (no v-bind) become empty string
    expect(list.attributes('shownodata')).toBeDefined()
    expect(list.attributes('scrollable')).toBeDefined()
    expect(list.attributes('hasactions')).toBeDefined()
    expect(list.attributes('linkable')).toBeDefined()
    expect(list.attributes('sortable')).toBeDefined()
  })

  it('fetchAssetFn calls agentSearchByQaul with correct arguments', () => {
    const wrapper = mountComponent()
    wrapper.vm.fetchAssetFn(undefined, undefined, 25, 0, null)
    expect(mockAgentSearchByQaul).toHaveBeenCalledWith({}, 25, 0, null)
  })

  it('handleRemoveMeter calls removeSoftwareMeterApi with assetId', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleRemoveMeter(42)
    expect(mockRemoveSoftwareMeterApi).toHaveBeenCalledWith(42)
  })

  it('handleRemoveMeter increments rendorCount on success', async () => {
    const wrapper = mountComponent()
    const initialCount = wrapper.vm.rendorCount
    await wrapper.vm.handleRemoveMeter(42)
    expect(wrapper.vm.rendorCount).toBe(initialCount + 1)
  })

  it('calls fetchAssetStatus on mount', () => {
    mountComponent()
    expect(mockFetchAssetStatus).toHaveBeenCalled()
  })

  it('initializes currentSelectedItemId as null', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.currentSelectedItemId).toBeNull()
  })

  it('initializes rendorCount as 1', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.rendorCount).toBe(1)
  })

  it('renders MDivider', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.stub-MDivider').exists()).toBe(true)
  })
})
