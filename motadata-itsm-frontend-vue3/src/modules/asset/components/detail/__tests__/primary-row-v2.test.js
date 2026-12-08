/**
 * Test type: Component
 * Covers: modules/asset/components/detail/primary-row-v2.vue — meta bar entries
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    assetStatus: { value: [{ key: 1, text: 'In Use', color: 'green' }] },
    cmdbStatus: { value: [] },
  }),
}))

vi.mock('@/state/impact/helpers', () => ({
  useImpactComputed: () => ({ impacts: { value: [{ id: 1, name: 'Low', color: 'green' }] } }),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypes: { value: [{ id: 7, name: 'Windows Server' }] } }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({ ciTypes: { value: [] } }),
}))

vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupComputed: () => ({
    technicianGroups: { value: [{ id: 4, name: 'End User Computing' }] },
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['problem'] } }),
}))

import PrimaryRowV2 from '@/modules/asset/components/detail/primary-row-v2.vue'

const mountRow = (resource = {}) =>
  shallowMount(PrimaryRowV2, {
    props: { resource, updateApi: vi.fn() },
  })

const entries = (wrapper) => wrapper.findComponent({ name: 'DetailMetaRow' }).props('entries')
const entry = (wrapper, key) => entries(wrapper).find((e) => e.key === key)

describe('AssetPrimaryRowV2 used-by holders', () => {
  const row = (ids) => mountRow({ assetTypeId: 7, assignedUserIds: ids }).vm.$.setupState

  it('shows the first holder and folds the rest behind the +N hover', () => {
    const state = row([11, 12, 13])
    expect(state.visibleUsedByIds).toEqual([11])
    expect(state.hiddenUsedByIds).toEqual([12, 13])
  })

  it('has nothing to fold for a single holder', () => {
    expect(row([11]).hiddenUsedByIds).toEqual([])
  })
})

describe('AssetPrimaryRowV2 meta entries', () => {
  const assigned = {
    assetTypeId: 7,
    statusId: 1,
    impactId: 1,
    assignedUserIds: [11],
    managedByGroupId: 4,
    managedById: 12,
  }

  it('names the holders when the asset has them', () => {
    const wrapper = mountRow(assigned)
    expect(entry(wrapper, 'managed_by_group').value).toBe('End User Computing')
    // Used By and Managed By render their people through the icon slot, so the
    // entry carries a label and no value of its own.
    expect(entry(wrapper, 'used_by').value).toBeUndefined()
    expect(entry(wrapper, 'managed_by').value).toBeUndefined()
  })

  // The reference always lists these three, and the sidebar already reports
  // them as Unassigned; dropping them made the row's shape depend on the record.
  it('keeps the ownership entries and marks them unassigned when nobody holds them', () => {
    const wrapper = mountRow({ assetTypeId: 7, statusId: 1 })
    expect(entry(wrapper, 'used_by').value).toBe('unassigned')
    expect(entry(wrapper, 'managed_by_group').value).toBe('unassigned')
    expect(entry(wrapper, 'managed_by').value).toBe('unassigned')
  })

  it('shows the created date with its relative time, like the header sub-line', () => {
    const createdAt = Date.now() - 5 * 60 * 1000
    const value = entry(mountRow({ assetTypeId: 7, createdAt }), 'created').value
    expect(value).toMatch(/\(5 minutes ago\)$/)
    expect(value.indexOf('(')).toBeGreaterThan(0)
  })

  it('orders the row as the reference does', () => {
    expect(entries(mountRow(assigned)).map((e) => e.key)).toEqual([
      'asset_type',
      'status',
      'used_by',
      'impact',
      'managed_by_group',
      'managed_by',
    ])
  })

  it.each(['asset_software', 'asset_consumable'])('omits Used By for %s', (moduleName) => {
    const wrapper = shallowMount(PrimaryRowV2, {
      props: { resource: assigned, moduleName, updateApi: vi.fn() },
    })
    expect(entry(wrapper, 'used_by')).toBeUndefined()
    expect(entry(wrapper, 'managed_by')).toBeDefined()
  })

  it.each(['asset_non_it', 'cmdb'])('keeps Used By for %s', (moduleName) => {
    const wrapper = shallowMount(PrimaryRowV2, {
      props: { resource: assigned, moduleName, updateApi: vi.fn() },
    })
    expect(entry(wrapper, 'used_by')).toBeDefined()
  })

  it('shows a stock level entry for consumables only, coloured by level', () => {
    const stock = (moduleName, resource) =>
      entry(
        shallowMount(PrimaryRowV2, { props: { resource, moduleName, updateApi: vi.fn() } }),
        'stock'
      )
    expect(stock('asset_consumable', { availableQuantity: 6, minQuantity: 10 })).toMatchObject({
      value: '6 low_stock',
      color: 'var(--secondary-yellow)',
    })
    expect(stock('asset_consumable', { availableQuantity: 0 }).value).toBe('0 out_of_stock')
    expect(stock('asset_consumable', {})).toBeUndefined()
    expect(stock('asset_hardware', { availableQuantity: 6 })).toBeUndefined()
  })

  it('drops the avatar for an unheld Managed By so only the placeholder shows', () => {
    expect(mountRow({ assetTypeId: 7 }).findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(
      false
    )
  })
})

describe('AssetPrimaryRowV2 system tags', () => {
  const row = (wrapper) => wrapper.findComponent({ name: 'DetailMetaRow' })

  it('passes system tags through the shared row instead of a trailing slot', () => {
    const wrapper = mountRow({ varianceDetected: true, spam: true })
    const keys = row(wrapper)
      .props('tags')
      .map((tag) => tag.key)
    expect(keys).toEqual(['spam', 'variance_detected'])
    expect(wrapper.findComponent({ name: 'SystemTagsRow' }).exists()).toBe(false)
  })

  it('renders no tags for a clean record', () => {
    expect(row(mountRow({})).props('tags')).toEqual([])
  })

  it('re-emits identifiedAsProblem when that tag is clicked', () => {
    const wrapper = mountRow({ identifiedAsProblem: true })
    row(wrapper).vm.$emit('tag-click', { key: 'identified_as_problem' })
    expect(wrapper.emitted('identifiedAsProblem')).toHaveLength(1)
  })

  it('clears spam through updateApi when the spam tag is closed', () => {
    const updateApi = vi.fn()
    const wrapper = shallowMount(PrimaryRowV2, {
      props: { resource: { id: 9, spam: true }, updateApi },
    })
    row(wrapper).vm.$emit('tag-close', { key: 'spam' })
    expect(updateApi).toHaveBeenCalledWith({ id: 9, spam: false })
  })
})
