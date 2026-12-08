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
vi.mock('@/modules/asset-management/components/recorded-rdp-sessions/../../api/rdp-configuration-api', () => ({
  getRdpRecordingFoldersApi: vi.fn(() => Promise.resolve([])),
}))

import RecordedRdpSessions from '@/modules/asset-management/components/recorded-rdp-sessions/recorded-rdp-sessions.vue'

describe('RecordedRdpSessions', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(RecordedRdpSessions, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('folders starts as empty array', () => {
    expect(wrapper.vm.folders).toEqual([])
  })

  it('activeFolder starts as null', () => {
    expect(wrapper.vm.activeFolder).toBeNull()
  })

  it('handleFolderSelect sets activeFolder', () => {
    wrapper.vm.handleFolderSelect({ folderName: 'session-2024' })
    expect(wrapper.vm.activeFolder).toBe('session-2024')
  })

  it('renders FlotoNoData when folders is empty', () => {
    expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
  })
})
