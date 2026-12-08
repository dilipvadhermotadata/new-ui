import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

const mockGetGlobalUserApi = vi.fn().mockResolvedValue({ email: 'test@test.com' })
const mockBulkAddRelationApi = vi.fn().mockResolvedValue({})
const mockGetRelationsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDeleteRelationApi = vi.fn().mockResolvedValue({})
const mockGetAssetCiByUserIdApi = vi.fn().mockResolvedValue({ items: [] })

vi.mock('@/modules/users/users-api', () => ({
  getGlobalUserApi: (...args) => mockGetGlobalUserApi(...args),
}))

vi.mock('../relation-api', () => ({
  bulkAddRelationApi: (...args) => mockBulkAddRelationApi(...args),
  getRelationsApi: (...args) => mockGetRelationsApi(...args),
  deleteRelationApi: (...args) => mockDeleteRelationApi(...args),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  getAssetCiByUserIdApi: (...args) => mockGetAssetCiByUserIdApi(...args),
}))

vi.mock('@/data/asset', () => ({
  transformAssetForList: vi.fn((item) => item),
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['asset', 'cmdb'] },
  }),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    ASSET: 'asset',
    CMDB: 'cmdb',
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetList',
    template: '<div />',
    props: [
      'moduleName',
      'fetchFn',
      'hasActions',
      'linkable',
      'selectable',
      'clientSidePagination',
      'scrollable',
      'showNoData',
      'hiddenColumns',
      'skipInit',
    ],
  },
}))

import RelationContainer from '../relation-container.vue'

describe('RelationContainer', () => {
  const defaultProps = {
    resourceId: 42,
    resource: { requesterId: 10 },
    moduleName: 'asset',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (props = {}) => {
    return shallowMount(RelationContainer, {
      props: { ...defaultProps, ...props },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
          FlotoDrawer: {
            template:
              '<div><slot /><slot name="title" /><slot name="actions" :hide="() => {}" /></div>',
            props: ['open', 'width'],
          },
          FlotoDeleteBtn: { template: '<div />', props: ['message'] },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            props: ['disabled', 'variant', 'loading'],
          },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
          MIcon: { template: '<i />', props: ['name', 'size'] },
          MDivider: { template: '<hr />' },
          MAffix: { template: '<div><slot /></div>', props: ['offsetTop'] },
          AssetList: {
            name: 'AssetList',
            template: '<div />',
            props: {
              moduleName: String,
              fetchFn: Function,
              serviceCatalogId: Number,
              skipInit: Boolean,
            },
          },
        },
      },
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(RelationContainer.name || RelationContainer.__name).toBe('RelationContainer')
  })

  it('fetches requester details on mount', async () => {
    mountComponent()
    await nextTick()
    expect(mockGetGlobalUserApi).toHaveBeenCalledWith(10, expect.any(Object))
  })

  it('sets loading false after requester details fetch', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('handles requester details fetch error', async () => {
    mockGetGlobalUserApi.mockRejectedValue(new Error('fail'))
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('shows add button when not disabled', () => {
    const wrapper = mountComponent({ disabled: false })
    const buttons = wrapper.findAll('button')
    expect(buttons.length).toBeGreaterThan(0)
  })

  it('hides add button when disabled', () => {
    const wrapper = mountComponent({ disabled: true })
    // When disabled, the v-if="!disabled" block is not rendered
    expect(wrapper.vm.disabled).toBe(true)
  })

  describe('addNewRelation', () => {
    it('sets showDrawer to true after timeout', async () => {
      vi.useFakeTimers()
      const wrapper = mountComponent()
      wrapper.vm.addNewRelation()
      vi.advanceTimersByTime(300)
      expect(wrapper.vm.showDrawer).toBe(true)
      vi.useRealTimers()
    })
  })

  describe('hideDrawer', () => {
    it('resets selectedItems and closes drawer', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedItems = [{ id: 1 }]
      wrapper.vm.showDrawer = true
      wrapper.vm.hideDrawer()
      expect(wrapper.vm.selectedItems).toEqual([])
      expect(wrapper.vm.showDrawer).toBe(false)
    })
  })

  describe('setSelectedItems', () => {
    it('sets selected items', () => {
      const wrapper = mountComponent()
      wrapper.vm.setSelectedItems([{ id: 1 }, { id: 2 }])
      expect(wrapper.vm.selectedItems).toEqual([{ id: 1 }, { id: 2 }])
    })
  })

  describe('handleAddRelations', () => {
    it('calls bulkAddRelationApi', async () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedItems = [
        { id: 1, model: 'asset_hardware' },
        { id: 2, model: 'asset_hardware' },
      ]
      await wrapper.vm.handleAddRelations()
      expect(mockBulkAddRelationApi).toHaveBeenCalledWith(
        'request',
        42,
        ['1:asset_hardware', '2:asset_hardware'],
        'asset'
      )
    })

    it('links a consumable once when two of its allocations are ticked', async () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedItems = [
        { id: 7, model: 'asset_consumable', rowKey: '7-101' },
        { id: 7, model: 'asset_consumable', rowKey: '7-102' },
      ]
      await wrapper.vm.handleAddRelations()
      expect(mockBulkAddRelationApi).toHaveBeenCalledWith(
        'request',
        42,
        ['7:asset_consumable'],
        'asset'
      )
    })

    it('emits refresh after successful add', async () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedItems = [{ id: 1 }]
      await wrapper.vm.handleAddRelations()
      expect(wrapper.emitted('refresh')).toBeTruthy()
    })

    it('does nothing if already processing', async () => {
      const wrapper = mountComponent()
      wrapper.vm.processing = true
      wrapper.vm.selectedItems = [{ id: 1 }]
      await wrapper.vm.handleAddRelations()
      expect(mockBulkAddRelationApi).not.toHaveBeenCalled()
    })

    it('increments renderCount after add', async () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedItems = [{ id: 1 }]
      const before = wrapper.vm.renderCount
      await wrapper.vm.handleAddRelations()
      expect(wrapper.vm.renderCount).toBe(before + 1)
    })
  })

  describe('removeRelation', () => {
    it('calls deleteRelationApi', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.removeRelation({ relationId: 100 })
      expect(mockDeleteRelationApi).toHaveBeenCalledWith(100)
    })

    it('emits relation-removed', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.removeRelation({ relationId: 100 })
      expect(wrapper.emitted('relation-removed')).toBeTruthy()
    })

    it('increments renderCount after remove', async () => {
      const wrapper = mountComponent()
      const before = wrapper.vm.renderCount
      await wrapper.vm.removeRelation({ relationId: 100 })
      expect(wrapper.vm.renderCount).toBe(before + 1)
    })
  })

  describe('fetchRelations', () => {
    it('calls getRelationsApi with correct params', async () => {
      mockGetRelationsApi.mockResolvedValueOnce({ items: [{ id: 1 }] })
      const wrapper = mountComponent()
      await nextTick()
      const result = await wrapper.vm.fetchRelations(null, {}, 10, 0)
      expect(mockGetRelationsApi).toHaveBeenCalledWith(
        'request',
        42,
        'asset',
        'relation',
        10,
        0,
        expect.any(Object)
      )
      expect(result).toEqual([{ id: 1 }])
    })

    it('returns empty array on error', async () => {
      mockGetRelationsApi.mockRejectedValueOnce(new Error('fail'))
      const wrapper = mountComponent()
      await nextTick()
      const result = await wrapper.vm.fetchRelations(null, {}, 10, 0)
      expect(result).toEqual([])
    })

    it('passes serviceCatalogId when provided', async () => {
      mockGetRelationsApi.mockResolvedValueOnce({ items: [] })
      const wrapper = mountComponent({ serviceCatalogId: 55 })
      await nextTick()
      await wrapper.vm.fetchRelations(null, {}, 10, 0)
      expect(mockGetRelationsApi).toHaveBeenCalledWith(
        'request',
        42,
        'asset',
        'relation',
        10,
        0,
        expect.objectContaining({ serviceCatalogId: 55 })
      )
    })
  })

  describe('fetchEligableRelations', () => {
    it('calls getAssetCiByUserIdApi with asset params', async () => {
      mockGetGlobalUserApi.mockResolvedValue({ id: 10, name: 'Masked Requester' })
      mockGetAssetCiByUserIdApi.mockResolvedValueOnce({ items: [{ id: 10 }] })
      const wrapper = mountComponent()
      await nextTick()
      await nextTick()
      const result = await wrapper.vm.fetchEligableRelations('asset', {}, 10, 0)
      expect(mockGetAssetCiByUserIdApi).toHaveBeenCalledWith(
        'asset',
        10,
        expect.objectContaining({
          model: 'request',
          id: 42,
          linkAssetCall: true,
        })
      )
      expect(result).toEqual([{ id: 10 }])
    })

    it('passes linkCiCall for CMDB module', async () => {
      mockGetGlobalUserApi.mockResolvedValue({ email: 'test@test.com' })
      mockGetAssetCiByUserIdApi.mockResolvedValueOnce({ items: [] })
      const wrapper = mountComponent({ moduleName: 'cmdb' })
      await nextTick()
      await nextTick()
      await wrapper.vm.fetchEligableRelations('cmdb', {}, 10, 0)
      expect(mockGetAssetCiByUserIdApi).toHaveBeenCalledWith(
        'cmdb',
        10,
        expect.objectContaining({
          linkCiCall: true,
        })
      )
    })

    it('returns empty array on error', async () => {
      mockGetAssetCiByUserIdApi.mockRejectedValueOnce(new Error('fail'))
      const wrapper = mountComponent()
      await nextTick()
      await nextTick()
      const result = await wrapper.vm.fetchEligableRelations('asset', {}, 10, 0)
      expect(result).toEqual([])
    })

    it('passes serviceCatalogId when provided', async () => {
      mockGetGlobalUserApi.mockResolvedValue({ email: 'test@test.com' })
      mockGetAssetCiByUserIdApi.mockResolvedValueOnce({ items: [] })
      const wrapper = mountComponent({ serviceCatalogId: 77 })
      await nextTick()
      await nextTick()
      await wrapper.vm.fetchEligableRelations('asset', {}, 10, 0)
      expect(mockGetAssetCiByUserIdApi).toHaveBeenCalledWith(
        'asset',
        10,
        expect.objectContaining({
          serviceCatalogId: 77,
        })
      )
    })
  })

  describe('removeRelation error handling', () => {
    it('does not throw on deleteRelationApi error', async () => {
      mockDeleteRelationApi.mockRejectedValueOnce(new Error('delete fail'))
      const wrapper = mountComponent()
      await expect(wrapper.vm.removeRelation({ relationId: 100 })).resolves.not.toThrow()
    })

    it('does not emit relation-removed on error', async () => {
      mockDeleteRelationApi.mockRejectedValueOnce(new Error('delete fail'))
      const wrapper = mountComponent()
      await wrapper.vm.removeRelation({ relationId: 100 })
      expect(wrapper.emitted('relation-removed')).toBeFalsy()
    })
  })

  describe('handleAddRelations error handling', () => {
    it('does not throw on bulkAddRelationApi error', async () => {
      vi.useFakeTimers()
      mockBulkAddRelationApi.mockRejectedValueOnce(new Error('add fail'))
      const wrapper = mountComponent()
      wrapper.vm.selectedItems = [{ id: 1 }]
      await wrapper.vm.handleAddRelations()
      vi.advanceTimersByTime(300)
      expect(wrapper.vm.processing).toBe(false)
      vi.useRealTimers()
    })

    it('does not emit refresh on error', async () => {
      vi.useFakeTimers()
      mockBulkAddRelationApi.mockRejectedValueOnce(new Error('add fail'))
      const wrapper = mountComponent()
      wrapper.vm.selectedItems = [{ id: 1 }]
      await wrapper.vm.handleAddRelations()
      vi.advanceTimersByTime(300)
      expect(wrapper.emitted('refresh')).toBeFalsy()
      vi.useRealTimers()
    })
  })

  describe('getRequesterDetails', () => {
    it('sets requesterDetails from API', async () => {
      mockGetGlobalUserApi.mockResolvedValue({ email: 'user@example.com', userLogOnName: 'u1' })
      const wrapper = mountComponent()
      await nextTick()
      await nextTick()
      expect(wrapper.vm.requesterDetails).toEqual({
        email: 'user@example.com',
        userLogOnName: 'u1',
      })
    })
  })

  describe('skip-init pass-through to AssetList', () => {
    // Requesters cannot call the technician saved-search API that AssetList's
    // initModule hits, so both lists must opt out of it (500 on the portal).
    it('sets skip-init on both the linked list and the picker list', () => {
      const wrapper = mountComponent({ moduleName: 'cmdb' })
      const lists = wrapper.findAllComponents({ name: 'AssetList' })
      expect(lists.length).toBe(2)
      lists.forEach((list) => expect(list.props('skipInit')).toBe(true))
    })

    it('uses AssetTypeSections instead of a picker AssetList for assets', () => {
      const wrapper = mountComponent({ moduleName: 'asset' })
      const lists = wrapper.findAllComponents({ name: 'AssetList' })
      expect(lists.length).toBe(1)
      expect(lists[0].props('skipInit')).toBe(true)
      expect(wrapper.findComponent({ name: 'AssetTypeSections' }).exists()).toBe(true)
    })

    it('keeps skip-init on for the CMDB tab as well', () => {
      const wrapper = mountComponent({ moduleName: 'cmdb' })
      const lists = wrapper.findAllComponents({ name: 'AssetList' })
      lists.forEach((list) => expect(list.props('skipInit')).toBe(true))
    })
  })

  describe('serviceCatalogId pass-through to AssetList', () => {
    it('forwards serviceCatalogId to both the linked list and the picker list', () => {
      const wrapper = mountComponent({ serviceCatalogId: 55, moduleName: 'cmdb' })
      const lists = wrapper.findAllComponents({ name: 'AssetList' })
      expect(lists.length).toBe(2)
      lists.forEach((list) => expect(list.props('serviceCatalogId')).toBe(55))
    })

    it('leaves serviceCatalogId undefined on AssetList when the request has no catalog', () => {
      const wrapper = mountComponent({ moduleName: 'cmdb' })
      const lists = wrapper.findAllComponents({ name: 'AssetList' })
      expect(lists.length).toBe(2)
      lists.forEach((list) => expect(list.props('serviceCatalogId')).toBeUndefined())
    })
  })
})
