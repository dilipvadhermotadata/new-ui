import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'admin' })) })),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => d) }))
vi.mock('@/modules/asset-management/components/eosl-sync/eosl-management-api', () => ({
  getEoslSyncSettingApi: vi.fn(() => Promise.resolve({ enableSchedule: false })),
  updateEoslSyncSettingApi: vi.fn(() => Promise.resolve({})),
  updateEoslSyncSettingManuallApi: vi.fn(() => Promise.resolve()),
  getProcessStatusApi: vi.fn(() => Promise.resolve(false)),
}))

import UpdateEoslDb from '@/modules/asset-management/components/eosl-sync/update-eosl-db.vue'

describe('UpdateEoslDb', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(UpdateEoslDb, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('formData enableSchedule starts false', () => {
    expect(wrapper.vm.formData.enableSchedule).toBe(false)
  })

  it('processing starts false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('isProcessRunning starts false', () => {
    expect(wrapper.vm.isProcessRunning).toBe(false)
  })

  it('renders FlotoContentLoader', () => {
    expect(wrapper.findComponent({ name: 'FlotoContentLoader' }).exists()).toBe(true)
  })
})
