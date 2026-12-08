/**
 * Test type: Component
 * Covers: modules/asset-management/components/manage-baseline/baseline-detail/primary-row-v2.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/components/detail-card/detail-meta-row.vue', () => ({
  default: { name: 'DetailMetaRow', props: ['entries'], template: '<div />' },
}))

import { useAssetTypeStore } from '@/state/asset-type/helpers'
import PrimaryRowV2 from '@/modules/asset-management/components/manage-baseline/baseline-detail/primary-row-v2.vue'

const entries = (resource) =>
  mount(PrimaryRowV2, { props: { resource } })
    .findComponent({ name: 'DetailMetaRow' })
    .props('entries')

describe('BaselinePrimaryRowV2', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useAssetTypeStore().assetTypes = [
      { id: 1, name: 'Hardware', children: [{ id: 2, name: 'Computer', children: [] }] },
    ]
  })

  it('loads asset types itself, since a cold admin page has none yet', () => {
    const init = vi.spyOn(useAssetTypeStore(), 'init').mockResolvedValue()
    entries({ status: 'draft', assetTypeId: 2 })
    expect(init).toHaveBeenCalledTimes(1)
  })

  it('shows status, asset type, published/updated dates and the asset count', () => {
    const list = entries({
      status: 'published',
      assetTypeId: 2,
      publishedDate: 10,
      updatedAt: 20,
      totalAssociatedAssetCount: 3,
    })
    expect(list.map((e) => e.key)).toEqual([
      'status',
      'assetTypeId',
      'publishedDate',
      'updatedAt',
      'totalAssociatedAssetCount',
    ])
    expect(list.map((e) => e.value)).toEqual(['Published', 'Computer', 'dt:10', 'dt:20', '3'])
    expect(list[0].color).toBeTruthy()
  })

  it('falls back to --- and 0 like the legacy row', () => {
    const list = entries({})
    expect(list.map((e) => e.value)).toEqual(['---', '---', '---', '---', '0'])
  })
})
