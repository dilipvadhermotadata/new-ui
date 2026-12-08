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
vi.mock('@/modules/asset-management/components/prohibited-software-rule/../../api/prohibited-rules-api', () => ({
  bulkDeleteApi: vi.fn(() => Promise.resolve()),
  bulkEnableOrDisableApi: vi.fn(() => Promise.resolve()),
}))

import BulkActions from '@/modules/asset-management/components/prohibited-software-rule/bulk-actions.vue'

describe('BulkActions (prohibited-software-rule)', () => {
  const selectedItemIds = [1, 2]
  const refreshList = vi.fn()
  const toggleSelectAll = vi.fn()

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(BulkActions, {
      props: { moduleName: 'software_rules', selectedItemIds, items: [], toggleSelectAll, refreshList },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('actions computed includes delete, enable, disable', () => {
    expect(wrapper.vm.actions).toContain('delete')
    expect(wrapper.vm.actions).toContain('enable')
    expect(wrapper.vm.actions).toContain('disable')
  })

  it('bulkDelete calls api and refreshList', async () => {
    const { bulkDeleteApi } = await import('@/modules/asset-management/components/prohibited-software-rule/../../api/prohibited-rules-api')
    await wrapper.vm.bulkDelete()
    expect(bulkDeleteApi).toHaveBeenCalledWith(selectedItemIds)
    expect(refreshList).toHaveBeenCalled()
  })

  it('bulkEnable calls enable api', async () => {
    const { bulkEnableOrDisableApi } = await import('@/modules/asset-management/components/prohibited-software-rule/../../api/prohibited-rules-api')
    await wrapper.vm.bulkEnable()
    expect(bulkEnableOrDisableApi).toHaveBeenCalledWith(selectedItemIds, false)
  })

  it('bulkDisable calls disable api', async () => {
    const { bulkEnableOrDisableApi } = await import('@/modules/asset-management/components/prohibited-software-rule/../../api/prohibited-rules-api')
    await wrapper.vm.bulkDisable()
    expect(bulkEnableOrDisableApi).toHaveBeenCalledWith(selectedItemIds, true)
  })
})
