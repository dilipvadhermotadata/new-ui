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
vi.mock('@ui', () => ({ errorToast: vi.fn() }))
vi.mock('@/modules/asset-management/components/discovery-component/poller-build-tab.vue', () => ({ default: { name: 'PollerBuildTab', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/poller-history-tab.vue', () => ({ default: { name: 'PollerHistoryTab', template: '<span/>' } }))

import PollerBuild from '@/modules/asset-management/components/discovery-component/poller-build.vue'

describe('PollerBuild', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(PollerBuild, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen defaults to false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('currentTab defaults to build', () => {
    expect(wrapper.vm.currentTab).toBe('build')
  })

  it('cancelAction closes drawer', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('uploadDoneError calls errorToast', async () => {
    const { errorToast } = await import('@ui')
    wrapper.vm.uploadDoneError({}, 'Upload Error')
    expect(errorToast).toHaveBeenCalledWith('Upload Error')
  })
})
