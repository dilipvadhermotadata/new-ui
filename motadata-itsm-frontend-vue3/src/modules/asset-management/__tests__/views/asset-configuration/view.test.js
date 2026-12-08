import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { back, push } = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn() }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push, replace: vi.fn(), back }),
  useRoute: () => ({
    params: { id: '7', configType: 'usb_configuration' },
    query: {},
    meta: {},
    name: 'test-route',
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('./detail.vue', () => ({ default: { template: '<div />', name: 'Detail', props: ['moduleName', 'resourceId'] } }), { virtual: true })

import AssetConfigurationView from '../../../views/asset-configuration/view.vue'

describe('AssetConfigurationView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetConfigurationView, { global: { plugins: [createPinia()] } })
    expect(wrapper.exists()).toBe(true)
  })

  it('handleDeleteAssetConfiguration calls router.back', () => {
    const wrapper = shallowMount(AssetConfigurationView, { global: { plugins: [createPinia()] } })
    wrapper.vm.handleDeleteAssetConfiguration()
    expect(back).toHaveBeenCalled()
  })

  it('exposes route params to template via useRoute()', () => {
    const wrapper = shallowMount(AssetConfigurationView, { global: { plugins: [createPinia()] } })
    expect(wrapper.vm.route.params).toEqual({ id: '7', configType: 'usb_configuration' })
  })
})
