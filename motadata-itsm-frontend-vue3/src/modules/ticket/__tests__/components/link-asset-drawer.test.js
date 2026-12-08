import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockGetAssetCiByUserIdApi = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ items: [{ id: 1 }, { id: 2 }] })
)

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    FEEDBACK: 'feedback',
    SERVICE_CATALOG: 'servicecatalog',
  }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
  },
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))
vi.mock('@/modules/asset/asset-api', () => ({
  getAssetCiByUserIdApi: mockGetAssetCiByUserIdApi,
}))
vi.mock('@/components/relation/asset-selection-container.vue', () => ({
  default: { name: 'AssetSelectionContainer', template: '<div />' },
}))
vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: { name: 'AssetSelectionList', template: '<div />' },
}))

import LinkAssetDrawer from '../../components/link-asset-drawer.vue'

describe('link-asset-drawer.vue', () => {
  const mount = (props = {}) =>
    shallowMount(LinkAssetDrawer, {
      props: { ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetAssetCiByUserIdApi.mockResolvedValue({ items: [{ id: 1 }, { id: 2 }] })
  })

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders link asset button by default', () => {
    const wrapper = mount()
    expect(wrapper.find('#link-asset-btn').exists()).toBe(true)
  })

  it('does not show drawer initially', () => {
    const wrapper = mount()
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('displays selected assets when provided', () => {
    const wrapper = mount({
      defaultSelectedAssets: [
        { id: 1, model: 'laptop', name: 'Laptop 1', displayName: 'LP1', guid: 'g1' },
      ],
    })
    expect(wrapper.findAll('.selected-asset').length).toBe(1)
  })

  it('emits change when removeAsset is called', () => {
    const assets = [
      { id: 1, model: 'laptop', name: 'A', displayName: 'A', guid: 'g1' },
      { id: 2, model: 'laptop', name: 'B', displayName: 'B', guid: 'g2' },
    ]
    const wrapper = mount({ defaultSelectedAssets: assets })
    wrapper.vm.removeAsset(assets[0])
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(wrapper.emitted('change')[0][0]).toHaveLength(1)
  })

  it('disables button when isDisabled prop is true', () => {
    const wrapper = mount({ isDisabled: true })
    const btn = wrapper.find('#link-asset-btn')
    expect(btn.attributes('disabled')).toBeDefined()
  })

  it('addNewRelation does nothing when isDisabled', () => {
    const wrapper = mount({ isDisabled: true })
    wrapper.vm.addNewRelation()
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('addNewRelation opens drawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mount()
    wrapper.vm.addNewRelation()
    vi.advanceTimersByTime(300)
    expect(wrapper.vm.showDrawer).toBe(true)
    vi.useRealTimers()
  })

  it('hideDrawer resets state', () => {
    const wrapper = mount()
    wrapper.vm.showDrawer = true
    wrapper.vm.selectedItems = [{ id: 1 }]
    wrapper.vm.hideDrawer()
    expect(wrapper.vm.showDrawer).toBe(false)
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('setSelectedItems merges with defaultSelectedAssets', () => {
    const wrapper = mount({
      defaultSelectedAssets: [{ id: 1, model: 'laptop', guid: 'g1' }],
    })
    wrapper.vm.setSelectedItems([{ id: 2, model: 'laptop', guid: 'g2' }])
    expect(wrapper.vm.selectedItems).toHaveLength(2)
  })

  it('handleAddRelations emits change and hides', () => {
    const wrapper = mount()
    wrapper.vm.selectedItems = [{ id: 1 }]
    wrapper.vm.handleAddRelations()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('handleAddRelations no-op when processing', () => {
    const wrapper = mount()
    wrapper.vm.processing = true
    wrapper.vm.handleAddRelations()
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  it('getAssetCiName returns asset name for asset module', () => {
    const wrapper = mount()
    const result = wrapper.vm.getAssetCiName({ name: 'A', displayName: 'B' })
    expect(result).toContain('A')
  })

  it('getAssetCiName returns ci name for cmdb module', () => {
    const wrapper = mount({ moduleName: 'cmdb' })
    const result = wrapper.vm.getAssetCiName({ ciName: 'CI', ciDisplayName: 'D' })
    expect(result).toContain('CI')
  })

  it('handleAssetSubModuleChange updates excludedItemsById', () => {
    const wrapper = mount({
      defaultSelectedAssets: [
        { id: 5, model: 'laptop' },
        { id: 6, model: 'laptop' },
        { id: 7, model: 'desktop' },
      ],
    })
    wrapper.vm.handleAssetSubModuleChange('laptop')
    expect(wrapper.vm.excludeItemsById).toEqual([5, 6])
  })

  it('selectionComponent returns AssetSelectionList for cmdb', () => {
    const wrapper = mount({ moduleName: 'cmdb' })
    expect(wrapper.vm.selectionComponent.name).toBe('AssetSelectionList')
  })

  it('selectionComponent returns AssetSelectionContainer by default', () => {
    const wrapper = mount({ moduleName: 'asset' })
    expect(wrapper.vm.selectionComponent.name).toBe('AssetSelectionContainer')
  })

  it('uses GroupBy for excludedItemGropByModuleName when not portal', () => {
    const wrapper = mount({
      defaultSelectedAssets: [{ id: 1, model: 'laptop' }],
    })
    expect(wrapper.vm.excludedItemGropByModuleName).toEqual({
      laptop: [{ id: 1, model: 'laptop' }],
    })
  })

  it('renders cmdb mode link button text', () => {
    const wrapper = mount({ moduleName: 'cmdb' })
    expect(wrapper.find('#link-asset-btn').exists()).toBe(true)
  })
})
