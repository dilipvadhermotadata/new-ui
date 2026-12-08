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
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getPollerBuildApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  updatePollerBuild: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  agentOsPlatformOptions: vi.fn(() => [
    { key: 'windows', text: 'Windows' },
    { key: 'unix', text: 'Unix' },
  ]),
}))

import PollerBuildTab from '@/modules/asset-management/components/discovery-component/poller-build-tab.vue'

describe('PollerBuildTab', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(PollerBuildTab, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has 3 columns', () => {
    expect(wrapper.vm.tableColumns).toHaveLength(3)
  })

  it('getPollerBuild returns every platform, including unix', async () => {
    const { getPollerBuildApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    vi.mocked(getPollerBuildApi).mockResolvedValueOnce({
      items: [{ platform: 'windows' }, { platform: 'unix' }],
      total: 2,
    })
    const result = await wrapper.vm.getPollerBuild(10, 0)
    expect(result.items).toHaveLength(2)
    expect(result.items.map((i) => i.platform)).toEqual(['windows', 'unix'])
    expect(result.total).toBe(2)
  })

  it('getPollerBuild defaults items to an empty array when the API omits them', async () => {
    const { getPollerBuildApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    vi.mocked(getPollerBuildApi).mockResolvedValueOnce({ total: 0 })
    const result = await wrapper.vm.getPollerBuild(10, 0)
    expect(result.items).toEqual([])
  })

  it('uploadDoneSuccess calls updatePollerBuild', async () => {
    const { updatePollerBuild } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    try {
      await wrapper.vm.uploadDoneSuccess({ files: [], platform: 'windows', arch: 'x64' })
    } catch (_) {}
    expect(updatePollerBuild).toHaveBeenCalled()
  })
})
