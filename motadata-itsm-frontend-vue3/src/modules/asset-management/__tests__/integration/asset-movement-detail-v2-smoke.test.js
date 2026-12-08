/**
 * Test type: Integration
 * Covers: asset movement V2 shell rendered with its real header, meta row, sidebar and properties panel
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), resolve: () => ({ href: '/x' }) }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import DetailV2 from '@/modules/asset-management/components/asset-movement-detail/detail-v2.vue'

describe('Asset movement V2 shell — real children', () => {
  it('renders header, meta row and the properties panel without errors', async () => {
    setActivePinia(createPinia())
    const errors = []
    const wrapper = mount(DetailV2, {
      props: {
        resource: {
          id: 3,
          name: 'AM-3',
          movementType: 'asset_transfer',
          returnableType: 'temporary_transfer',
          approvalStatus: 'pending',
          referenceNumber: 'REF-9',
        },
        moduleName: 'asset_movement',
        updateApi: vi.fn(() => Promise.resolve({})),
        allowedTabs: [{ id: 'assets', name: 'Assets' }],
        activeTabKey: 'assets',
      },
      global: { config: { errorHandler: (e) => errors.push(e) } },
    })
    await flushPromises()
    expect(errors).toEqual([])
    expect(wrapper.find('.detail-v2-root').exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell').exists()).toBe(true)
    // Transfer-only rows reach the real properties panel; vendor (repair-only) does not.
    const labels = wrapper
      .findAllComponents({ name: 'PinnableFieldRow' })
      .map((row) => row.props('label'))
    expect(labels).toEqual([
      'status',
      'movement_type',
      'movement_date',
      'returnable_type',
      'from_location',
      'to_location',
      'from_department',
      'to_department',
      'expected_return_date',
      'closed_date',
      'last_updated_date',
      'created_by',
      'created_date',
    ])
  })
})
