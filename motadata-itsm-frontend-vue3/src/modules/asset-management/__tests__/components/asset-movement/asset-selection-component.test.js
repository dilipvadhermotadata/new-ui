import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset' },
}))
vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import AssetSelectionComponent from '../../../components/asset-movement/asset-selection-component.vue'

describe('AssetSelectionComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const defaultMovement = { id: 1, movementType: 'send_to_repair', approvalStatus: 'none' }

  it('renders without error', () => {
    const wrapper = shallowMount(AssetSelectionComponent, {
      props: { movement: defaultMovement },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults modelValue to empty array', () => {
    const wrapper = shallowMount(AssetSelectionComponent, {
      props: { movement: defaultMovement },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('modelValue')).toEqual([])
  })

  it('accepts modelValue prop', () => {
    const wrapper = shallowMount(AssetSelectionComponent, {
      props: { movement: defaultMovement, modelValue: [{ id: 1, name: 'AST-001' }] },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('modelValue')).toHaveLength(1)
  })

  it('accepts type prop', () => {
    const wrapper = shallowMount(AssetSelectionComponent, {
      props: { movement: defaultMovement, type: 'hardware' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('type')).toBe('hardware')
  })

  it('accepts movement prop', () => {
    const movement = { id: 1, movementType: 'send_to_repair' }
    const wrapper = shallowMount(AssetSelectionComponent, {
      props: { movement },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('movement')).toEqual(movement)
  })
})
