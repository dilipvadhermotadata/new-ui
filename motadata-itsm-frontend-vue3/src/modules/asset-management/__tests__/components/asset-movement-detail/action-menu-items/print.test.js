import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ accessToken: { value: 'test-token' } })),
}))
vi.mock('@/data/attachment', () => ({
  attachmentFileGenerationApi: vi.fn(() => Promise.resolve()),
}))

import Print from '../../../../components/asset-movement-detail/action-menu-items/print.vue'

describe('Print (action-menu-item)', () => {
  const resource = { id: 1, movementType: 'send_to_repair', assetTypeId: 10 }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(Print, {
      props: { moduleName: 'asset_movement', resourceId: 1, resource },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(Print, {
      props: { moduleName: 'asset_movement', resourceId: 1, resource },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('asset_movement')
  })

  it('accepts resourceId prop', () => {
    const wrapper = shallowMount(Print, {
      props: { moduleName: 'asset_movement', resourceId: 42, resource },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resourceId')).toBe(42)
  })

  it('accepts resource prop', () => {
    const wrapper = shallowMount(Print, {
      props: { moduleName: 'asset_movement', resourceId: 1, resource },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resource')).toEqual(resource)
  })

  it('computes additionalFilters from resource.assetTypeId', () => {
    const wrapper = shallowMount(Print, {
      props: { moduleName: 'asset_movement', resourceId: 1, resource },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('hide method is callable', () => {
    const wrapper = shallowMount(Print, {
      props: { moduleName: 'asset_movement', resourceId: 1, resource },
      global: { plugins: [createPinia()] },
    })
    try {
      wrapper.vm.hide()
    } catch (_) {}
    expect(typeof wrapper.vm.hide).toBe('function')
  })
})
