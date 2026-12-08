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

vi.mock('@/constants', () => ({
  default: { CMDB: 'cmdb' },
}))

vi.mock('@components/custom-icon/asset-type-icon.vue', () => ({
  default: { name: 'AssetTypeIcon', template: '<div />' },
}))

vi.mock('../../asset-api', () => ({
  getAssetRelationshipsApi: vi.fn().mockResolvedValue([]),
  deleteAssetRelationshipApi: vi.fn().mockResolvedValue({}),
}))

import RelationshipList from '../../components/relationship/relationship-list.vue'

describe('RelationshipList', () => {
  const defaultProps = {
    source: {
      name: 'Asset1',
      displayName: 'Test Asset',
      model: 'asset_hardware',
      assetTypeId: 1,
      resourceId: 1,
    },
    moduleName: 'asset_hardware',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(RelationshipList, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('RelationshipList')
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = wrap()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.exists()).toBe(true)
  })

  it('initializes loading as true', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(true)
  })

  it('getIconForResource returns user for user model', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.getIconForResource('user')).toBe('user')
  })

  it('getIconForResource returns users for user_group model', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.getIconForResource('user_group')).toBe('users')
  })

  it('getIconForResource returns building for department model', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.getIconForResource('department')).toBe('building')
  })

  it('getIconForResource returns otherIcon for unknown model', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.getIconForResource('something_else')).toBe('otherIcon')
  })

  it('getIconForResource returns correct icon for different model types', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(typeof state.getIconForResource('asset_hardware')).toBe('string')
  })

  it('getRelations is called on mount and sets relations', async () => {
    const { getAssetRelationshipsApi } = await import('../../asset-api')
    getAssetRelationshipsApi.mockResolvedValueOnce([{ id: 1, relation: 'test' }])
    const wrapper = wrap()
    await vi.waitFor(() => {
      const state = wrapper.vm.$.setupState
      expect(state.relations).toHaveLength(1)
    })
  })

  it('removeRelationship calls deleteAssetRelationshipApi and emits remove', async () => {
    const { deleteAssetRelationshipApi, getAssetRelationshipsApi } = await import('../../asset-api')
    getAssetRelationshipsApi.mockResolvedValueOnce([
      { id: 1, relation: 'test' },
      { id: 2, relation: 'test2' },
    ])
    deleteAssetRelationshipApi.mockResolvedValueOnce({})
    const wrapper = wrap()
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.relations).toHaveLength(2)
    })
    await wrapper.vm.$.setupState.removeRelationship({ id: 1 })
    expect(deleteAssetRelationshipApi).toHaveBeenCalledWith(1, 'asset_hardware')
    expect(wrapper.emitted('remove')).toBeTruthy()
    expect(wrapper.vm.$.setupState.relations).toHaveLength(1)
  })
})
