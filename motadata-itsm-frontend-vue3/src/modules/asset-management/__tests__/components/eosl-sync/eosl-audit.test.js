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
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => d) }))
vi.mock('@/utils/object-difference', () => ({ getValueExistProperties: vi.fn((d) => d) }))
vi.mock('@/constants', () => ({ default: { ADMIN_AUDIT: 'admin_audit' } }))
vi.mock('@/modules/asset-management/components/eosl-sync/eosl-management-api', () => ({
  downloadAuditApi: vi.fn(() => Promise.resolve({})),
  getEoslSyncAuditApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import EoslAudit from '@/modules/asset-management/components/eosl-sync/eosl-audit.vue'

describe('EoslAudit', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(EoslAudit, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoFixedView', () => {
    expect(wrapper.findComponent({ name: 'FlotoFixedView' }).exists()).toBe(true)
  })

  it('showTimeFilter starts as false', () => {
    expect(wrapper.vm.showTimeFilter).toBe(false)
  })

  it('items starts as empty array', () => {
    expect(wrapper.vm.items).toEqual([])
  })

  it('refresh calls list.refresh', () => {
    wrapper.vm.list = { refresh: vi.fn() }
    wrapper.vm.refresh()
    expect(wrapper.vm.list.refresh).toHaveBeenCalled()
  })
})
