/**
 * Test type: Unit
 * Covers: modules/asset-management/composables/useAssetMovementFields.js
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v, _f, withTime) => `dt:${v}:${withTime}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))
vi.mock('@/components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />' },
}))

const findStatusFromId = vi.fn()
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ findStatusFromId }),
}))

import { useAssetMovementFields } from '@/modules/asset-management/composables/useAssetMovementFields'

function makeApi(propOverrides = {}, opts = {}) {
  const props = {
    resource: {},
    moduleName: 'asset_movement',
    disabled: false,
    isDraft: false,
    isTransferReceived: false,
    isApproval: false,
    ...propOverrides,
  }
  const emit = vi.fn()
  const api = useAssetMovementFields(props, {
    emit,
    searchQuery: ref(''),
    isPinned: () => false,
    ...opts,
  })
  return { api, emit }
}

const keys = (api) => api.unpinnedFieldKeys.value

describe('useAssetMovementFields — which fields show', () => {
  beforeEach(() => {
    findStatusFromId.mockReset()
    findStatusFromId.mockReturnValue({})
  })

  it('shows vendor (not departments) for a repair movement', () => {
    const { api } = makeApi({ resource: { movementType: 'send_to_repair' } })
    expect(keys(api)).toContain('vendorId')
    expect(keys(api)).not.toContain('fromDepartment')
    expect(keys(api)).not.toContain('toDepartment')
  })

  it('shows departments (not vendor) for a transfer', () => {
    const { api } = makeApi({ resource: { movementType: 'asset_transfer' } })
    expect(keys(api)).toEqual(expect.arrayContaining(['fromDepartment', 'toDepartment']))
    expect(keys(api)).not.toContain('vendorId')
  })

  it.each([
    ['send_to_repair', 'returnable', true],
    ['send_to_repair', 'non_returnable', false],
    ['asset_transfer', 'temporary_transfer', true],
    ['asset_transfer', 'permanent_transfer', false],
    ['return_from_repair', 'returnable', false],
  ])('expected return date for %s / %s → %s', (movementType, returnableType, shown) => {
    const { api } = makeApi({ resource: { movementType, returnableType } })
    expect(keys(api).includes('expectedDate')).toBe(shown)
  })

  it('hides approval status and last-updated-by until the record has them', () => {
    const { api } = makeApi({ resource: { movementType: 'send_to_repair' } })
    expect(keys(api)).not.toContain('approvalStatus')
    expect(keys(api)).not.toContain('lastUpdatedBy')
  })

  it('gives every visible field a label and a component', () => {
    const { api } = makeApi({
      resource: { movementType: 'send_to_repair', approvalStatus: 'approved' },
    })
    keys(api).forEach((key) => {
      expect(api.fieldLabel(key), key).toBeTruthy()
      expect(api.fieldComponent(key), key).toBeTruthy()
    })
  })
})

describe('useAssetMovementFields — edit gates match the legacy rows', () => {
  beforeEach(() => {
    findStatusFromId.mockReset()
    findStatusFromId.mockReturnValue({})
  })

  const disabledOf = (api, key) => api.fieldProps(key).disabled

  it('locks from-location on send to repair and to-location on return from repair', () => {
    expect(
      disabledOf(makeApi({ resource: { movementType: 'send_to_repair' } }).api, 'fromLocation')
    ).toBe(true)
    expect(
      disabledOf(makeApi({ resource: { movementType: 'send_to_repair' } }).api, 'toLocation')
    ).toBe(false)
    expect(
      disabledOf(makeApi({ resource: { movementType: 'return_from_repair' } }).api, 'toLocation')
    ).toBe(true)
    expect(
      disabledOf(makeApi({ resource: { movementType: 'return_from_repair' } }).api, 'fromLocation')
    ).toBe(false)
  })

  it('locks both locations of a repair movement once the host is disabled', () => {
    const { api } = makeApi({ resource: { movementType: 'return_from_repair' }, disabled: true })
    expect(disabledOf(api, 'fromLocation')).toBe(true)
  })

  it('keeps a transfer side locked until its counterpart is set', () => {
    const { api } = makeApi({ resource: { movementType: 'asset_transfer' }, isDraft: true })
    expect(disabledOf(api, 'fromLocation')).toBe(true)
    expect(disabledOf(api, 'toLocation')).toBe(true)
    expect(disabledOf(api, 'fromDepartment')).toBe(true)
    expect(disabledOf(api, 'toDepartment')).toBe(true)
  })

  it('opens a transfer "from" side only while drafting', () => {
    const resource = { movementType: 'asset_transfer', toLocation: 2, toDepartment: 3 }
    expect(disabledOf(makeApi({ resource, isDraft: true }).api, 'fromLocation')).toBe(false)
    expect(disabledOf(makeApi({ resource, isDraft: true }).api, 'fromDepartment')).toBe(false)
    expect(disabledOf(makeApi({ resource, isDraft: false }).api, 'fromLocation')).toBe(true)
    expect(disabledOf(makeApi({ resource, isDraft: false }).api, 'fromDepartment')).toBe(true)
  })

  it('opens a transfer "to" side until the transfer is received', () => {
    const resource = { movementType: 'asset_transfer', fromLocation: 1, fromDepartment: 4 }
    expect(disabledOf(makeApi({ resource }).api, 'toLocation')).toBe(false)
    expect(disabledOf(makeApi({ resource }).api, 'toDepartment')).toBe(false)
    expect(disabledOf(makeApi({ resource, isTransferReceived: true }).api, 'toLocation')).toBe(true)
    expect(disabledOf(makeApi({ resource, isTransferReceived: true }).api, 'toDepartment')).toBe(
      true
    )
  })

  it.each([
    [{ systemName: 'Completed' }, 'send_to_repair', true],
    [{ systemName: 'Cancelled' }, 'send_to_repair', true],
    [{ stage: 'complete' }, 'asset_transfer', true],
    [{ stage: 'receive_return' }, 'asset_transfer', true],
    [{ systemName: 'Requested' }, 'send_to_repair', false],
  ])('expected return date with status %o on %s locked → %s', (status, movementType, locked) => {
    findStatusFromId.mockReturnValue(status)
    const returnableType = movementType === 'asset_transfer' ? 'temporary_transfer' : 'returnable'
    const { api } = makeApi({ resource: { movementType, returnableType, movementDate: 5 } })
    expect(disabledOf(api, 'expectedDate')).toBe(locked)
    expect(api.fieldProps('expectedDate').minDate).toBe(5)
  })

  it('locks the expected return date on the approval screen', () => {
    const { api } = makeApi({
      resource: { movementType: 'send_to_repair', returnableType: 'returnable' },
      disabled: true,
    })
    expect(disabledOf(api, 'expectedDate')).toBe(true)
  })

  it('emits the change as a patch for the host update', () => {
    const { api, emit } = makeApi({ resource: { movementType: 'send_to_repair' } })
    api.fieldProps('toLocation')['onUpdate:modelValue'](9)
    expect(emit).toHaveBeenCalledWith('update:model-value', { toLocation: 9 })
  })
})

describe('useAssetMovementFields — values', () => {
  beforeEach(() => {
    findStatusFromId.mockReset()
  })

  it('renders the status from the store with its colour', () => {
    findStatusFromId.mockReturnValue({ name: 'Requested', color: '#888' })
    const { api } = makeApi({ resource: { statusId: 3 } })
    expect(api.fieldProps('status')).toEqual({ text: 'Requested', color: '#888' })
  })

  it('maps movement, returnable and asset type keys to labels', () => {
    findStatusFromId.mockReturnValue({})
    const { api } = makeApi({
      resource: {
        movementType: 'asset_transfer',
        returnableType: 'temporary_transfer',
        assetType: 'asset_non_it',
      },
    })
    expect(api.fieldProps('movementType').text).toBe('Asset Transfer')
    expect(api.fieldProps('returnableType').text).toBe('Temporary Transfer')
    expect(api.fieldProps('assetType').text).toBe('Non IT')
  })

  it('shows the movement date without time and the updated time with a timeago', () => {
    findStatusFromId.mockReturnValue({})
    const { api } = makeApi({ resource: { movementDate: 10, updatedTime: 20 } })
    expect(api.fieldProps('movementDate').text).toBe('dt:10:false')
    expect(api.fieldProps('updatedTime')).toEqual({ text: 'dt:20:undefined', subText: 'ta:20' })
  })

  it('falls back to --- for unset values', () => {
    findStatusFromId.mockReturnValue({})
    const { api } = makeApi()
    expect(api.fieldProps('referenceNumber').text).toBe('---')
    expect(api.fieldProps('closedDate').text).toBe('---')
    expect(api.fieldProps('status').text).toBe('---')
  })
})

describe('useAssetMovementFields — approval stage', () => {
  const transfer = {
    movementType: 'asset_transfer',
    returnableType: 'temporary_transfer',
    approvalAskOnStatusId: 7,
  }

  beforeEach(() => {
    findStatusFromId.mockReset()
    findStatusFromId.mockImplementation((_m, id) => (id === 7 ? { stage: 'return_approval' } : {}))
  })

  it('shows the requested stage for a temporary transfer on the approval screen', () => {
    const { api } = makeApi({ resource: transfer, isApproval: true })
    expect(keys(api)).toContain('approvalStage')
    expect(api.fieldProps('approvalStage').text).toBe('return_approval')
  })

  it('stays hidden outside the approval screen', () => {
    const { api } = makeApi({ resource: transfer })
    expect(keys(api)).not.toContain('approvalStage')
  })
})

describe('useAssetMovementFields — search and pins', () => {
  beforeEach(() => {
    findStatusFromId.mockReset()
    findStatusFromId.mockReturnValue({})
  })

  it('filters by label and moves pinned keys out of their section', () => {
    const { api } = makeApi(
      { resource: { movementType: 'send_to_repair' } },
      { searchQuery: ref('location'), isPinned: (k) => k === 'toLocation' }
    )
    expect(api.pinnedFieldKeys.value).toEqual(['toLocation'])
    expect(api.unpinnedFieldKeysBySection.value.key).toEqual(['fromLocation'])
  })
})

describe('useAssetMovementFields — status field', () => {
  beforeEach(() => {
    findStatusFromId.mockReset()
    findStatusFromId.mockReturnValue({
      name: 'In Progress',
      stage: 'initiate_transfer',
      color: '#1',
    })
  })

  it('is a read-only dot unless status is editable', () => {
    const { api } = makeApi({ resource: { movementType: 'asset_transfer', statusId: 2 } })
    expect(api.fieldComponent('status').name).toBe('ReadonlyDotValue')
  })

  it('becomes a picker scoped to the transfer stage when editable', () => {
    const { api, emit } = makeApi({
      resource: { movementType: 'asset_transfer', statusId: 2 },
      statusEditable: true,
    })
    expect(api.fieldComponent('status')).toBe('FlotoStatusPicker')
    const p = api.fieldProps('status')
    expect(p).toMatchObject({ modelValue: 2, stage: 'initiate_transfer', searchable: false })
    p['onUpdate:modelValue'](2)
    p['onUpdate:modelValue'](5)
    expect(emit).toHaveBeenCalledTimes(1)
    expect(emit).toHaveBeenCalledWith('update:model-value', { statusId: 5 })
  })
})

describe('useAssetMovementFields — component shapes', () => {
  // PinnableFieldRow types `component` as String | Object; a functional component
  // (a bare Function) logs a prop warning on every render.
  it('passes every row component as a string or an object', () => {
    findStatusFromId.mockReturnValue({})
    const { api } = makeApi({
      resource: { movementType: 'send_to_repair', returnableType: 'returnable' },
    })
    api.unpinnedFieldKeys.value.forEach((key) => {
      expect(['string', 'object'], key).toContain(typeof api.fieldComponent(key))
    })
  })
})
