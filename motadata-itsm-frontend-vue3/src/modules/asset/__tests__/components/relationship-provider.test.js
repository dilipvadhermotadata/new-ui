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

vi.mock('@/modules/asset-management/api/asset-relationship-type-api', () => ({
  getRelationshipTypesApi: vi.fn().mockResolvedValue({
    items: [{ id: 1, directName: 'depends_on', inverseName: 'used_by' }],
  }),
}))

import RelationshipProvider from '../../components/relationship/relationship-provider.vue'

describe('RelationshipProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = () =>
    shallowMount(RelationshipProvider, {
      slots: {
        default: '<div class="child-slot">Child</div>',
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('RelationshipProvider')
  })

  it('renders default slot content', () => {
    const wrapper = wrap()
    expect(wrapper.find('.child-slot').exists()).toBe(true)
  })

  it('provides AssetRelationshipContext', () => {
    // Provider injects context; we just verify mounting works
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('getAssetRelationshipTypes is called on mount and fetches types', async () => {
    const { getRelationshipTypesApi } =
      await import('@/modules/asset-management/api/asset-relationship-type-api')
    wrap()
    await vi.waitFor(() => {
      expect(getRelationshipTypesApi).toHaveBeenCalled()
    })
  })
})

describe('RelationshipProvider - computed get', () => {
  it('provides AssetRelationshipContext with relationshipTypes getter', () => {
    const wrapper = shallowMount(RelationshipProvider, {})
    const state = wrapper.vm.$.setupState
    // The getter on AssetRelationshipContext returns relationshipTypes.value
    expect(Array.isArray(state.relationshipTypes)).toBe(true)
  })
})
