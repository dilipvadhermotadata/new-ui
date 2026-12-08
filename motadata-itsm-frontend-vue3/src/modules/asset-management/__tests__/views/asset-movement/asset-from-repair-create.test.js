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
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'movement-view' })),
  })),
}))
vi.mock('../../components/asset-movement/asset-movement-form.vue', () => ({ default: { template: '<div />', name: 'AssetMovementForm' } }), { virtual: true })
vi.mock('../../api/asset-movement-api', () => ({
  createAssetMovementApi: vi.fn(() => Promise.resolve({ id: 42 })),
}), { virtual: true })

import AssetFromRepairCreate from '../../../views/asset-movement/asset-from-repair-create.vue'

describe('AssetFromRepairCreate view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetFromRepairCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaultAssetMovement has movementType return_from_repair', () => {
    const wrapper = shallowMount(AssetFromRepairCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultAssetMovement.movementType).toBe('return_from_repair')
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(AssetFromRepairCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })
})
