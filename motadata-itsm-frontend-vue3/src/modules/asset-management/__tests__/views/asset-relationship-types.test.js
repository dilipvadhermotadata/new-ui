import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))

const {
  getRelationshipTypesApi,
  createRelationshipTypeApi,
  updateRelationshipTypeApi,
  deleteRelationshipTypeApi,
} = vi.hoisted(() => ({
  getRelationshipTypesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  createRelationshipTypeApi: vi.fn(() => Promise.resolve({})),
  updateRelationshipTypeApi: vi.fn(() => Promise.resolve({})),
  deleteRelationshipTypeApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('../../api/asset-relationship-type-api', () => ({
  getRelationshipTypesApi,
  createRelationshipTypeApi,
  updateRelationshipTypeApi,
  deleteRelationshipTypeApi,
}))

import AssetRelationshipTypes from '../../views/asset-relationship-types.vue'

describe('AssetRelationshipTypes view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetRelationshipTypes, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes searchTerm as empty string', () => {
    const wrapper = shallowMount(AssetRelationshipTypes, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('columns has expected keys', () => {
    const wrapper = shallowMount(AssetRelationshipTypes, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.columns.map((c) => c.key)
    expect(keys).toContain('id')
    expect(keys).toContain('directName')
    expect(keys).toContain('inverseName')
    expect(keys).toContain('action')
  })

  it('getAssetRelationshipTypes uses searchTerm', () => {
    const wrapper = shallowMount(AssetRelationshipTypes, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.getAssetRelationshipTypes(10, 0)
    expect(getRelationshipTypesApi).toHaveBeenCalledWith('', 10, 0)
  })

  it('deleteAssetRelationType calls API with id', () => {
    const wrapper = shallowMount(AssetRelationshipTypes, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.deleteAssetRelationType({ id: 42 })
    expect(deleteRelationshipTypeApi).toHaveBeenCalledWith(42)
  })
})
