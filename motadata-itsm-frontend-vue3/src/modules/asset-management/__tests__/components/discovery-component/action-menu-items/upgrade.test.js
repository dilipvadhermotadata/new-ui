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

import Upgrade from '@/modules/asset-management/components/discovery-component/action-menu-items/upgrade.vue'

describe('Upgrade', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(Upgrade, {
      props: {
        moduleName: 'poller',
        handleUpgradeItems: vi.fn(() => Promise.resolve()),
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal defaults to false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing defaults to false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction calls handleUpgradeItems and emits done', async () => {
    const handleUpgradeItems = vi.fn(() => Promise.resolve())
    const w = shallowMount(Upgrade, {
      props: { moduleName: 'poller', handleUpgradeItems },
      global: { plugins: [createPinia()] },
    })
    await w.vm.handleConfirmAction()
    expect(handleUpgradeItems).toHaveBeenCalled()
    expect(w.emitted('done')).toBeTruthy()
  })
})
