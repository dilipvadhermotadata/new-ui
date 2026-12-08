/**
 * Test type: Unit
 * Covers: modules/asset-management/composables/useBaselineFields.js
 */
import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))

import {
  useBaselineFields,
  baselineStatusOption,
} from '@/modules/asset-management/composables/useBaselineFields'

function makeApi(resource = {}, opts = {}) {
  return useBaselineFields(
    { resource, moduleName: 'baseline' },
    { searchQuery: ref(''), fieldFilter: ref('all'), isPinned: () => false, ...opts }
  )
}

describe('baselineStatusOption', () => {
  it('maps draft and published to the legacy picker options', () => {
    expect(baselineStatusOption('draft').text).toBe('Draft')
    expect(baselineStatusOption('published').text).toBe('Published')
    expect(baselineStatusOption('other')).toEqual({})
  })
})

describe('useBaselineFields', () => {
  it('splits the legacy fields into key and system sections', () => {
    const api = makeApi({ status: 'draft' })
    expect(api.unpinnedFieldKeysBySection.value).toEqual({
      key: ['status', 'assetTypeId', 'publishedDate', 'totalAssociatedAssetCount', 'technicianIds'],
      system: ['createdById', 'createdAt', 'updatedAt'],
    })
  })

  it('renders status as a coloured read-only value', () => {
    const api = makeApi({ status: 'published' })
    expect(api.fieldComponent('status').name).toBe('ReadonlyDotValue')
    expect(api.fieldProps('status')).toMatchObject({ text: 'Published' })
    expect(api.fieldProps('status').color).toBeTruthy()
    expect(makeApi({}).fieldProps('status').text).toBe('---')
  })

  it('shows asset type through the disabled picker, as the legacy row did', () => {
    const api = makeApi({ assetTypeId: 3 })
    expect(api.fieldComponent('assetTypeId')).toBe('FlotoAssetTypePicker')
    expect(api.fieldProps('assetTypeId')).toMatchObject({ modelValue: 3, disabled: true })
  })

  it('shows notify-to as read-only technician tags, or --- when nobody is notified', () => {
    const api = makeApi({ technicianIds: [1, 2] })
    expect(api.fieldComponent('technicianIds')).toBe('FlotoTechnicianPicker')
    expect(api.fieldProps('technicianIds')).toMatchObject({
      modelValue: [1, 2],
      disabled: true,
      asTag: true,
      multiple: true,
      wrap: false,
    })
    const none = makeApi({ technicianIds: [] })
    expect(none.fieldComponent('technicianIds').name).toBe('ReadonlyFieldValue')
    expect(none.fieldProps('technicianIds')).toEqual({ text: '---' })
  })

  it('formats dates and the asset count with legacy fallbacks', () => {
    const api = makeApi({ publishedDate: 5, createdAt: 1, totalAssociatedAssetCount: 4 })
    expect(api.fieldProps('publishedDate')).toEqual({ text: 'dt:5' })
    expect(api.fieldProps('createdAt')).toEqual({ text: 'dt:1', subText: 'ta:1' })
    expect(api.fieldProps('updatedAt')).toEqual({ text: '---' })
    expect(api.fieldProps('totalAssociatedAssetCount')).toEqual({ text: '4' })
    expect(makeApi({}).fieldProps('totalAssociatedAssetCount')).toEqual({ text: '0' })
    expect(makeApi({}).fieldProps('publishedDate')).toEqual({ text: '---' })
  })

  it('shows the creator through the user drawer', () => {
    const api = makeApi({ createdById: 9 })
    expect(api.fieldComponent('createdById')).toBe('FlotoUserDrawer')
    expect(api.fieldProps('createdById')).toMatchObject({ userId: 9, showAvatar: true })
  })

  it('narrows by search and by the empty/filled filter', () => {
    const searched = makeApi({}, { searchQuery: ref('notify') })
    expect(searched.unpinnedFieldKeys.value).toEqual(['technicianIds'])
    const filled = makeApi({ status: 'draft', createdAt: 1 }, { fieldFilter: ref('filled') })
    expect(filled.unpinnedFieldKeys.value).toEqual(['status', 'createdAt'])
    const required = makeApi({ status: 'draft' }, { fieldFilter: ref('required') })
    expect(required.unpinnedFieldKeys.value).toEqual([])
  })

  it('moves pinned fields out of their section', () => {
    const api = makeApi({}, { isPinned: (k) => k === 'updatedAt' })
    expect(api.pinnedFieldKeys.value).toEqual(['updatedAt'])
    expect(api.unpinnedFieldKeysBySection.value.system).not.toContain('updatedAt')
  })
})
