import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import { getAvailableColumnsForTable } from '../asset-movement-table-columns'

describe('getAvailableColumnsForTable', () => {
  it('returns fifteen columns', () => {
    expect(getAvailableColumnsForTable()).toHaveLength(15)
  })

  it('lists the column keys in order', () => {
    expect(getAvailableColumnsForTable().map((c) => c.key)).toEqual([
      'name',
      'status',
      'approvalStatus',
      'movementType',
      'requesterId',
      'fromLocation',
      'toLocation',
      'movementDate',
      'expectedDate',
      'assetType',
      'vendorId',
      'createdTime',
      'updatedTime',
      'closedDate',
      'createdById',
    ])
  })

  it('names every column with its translation key', () => {
    expect(getAvailableColumnsForTable().map((c) => c.name)).toEqual([
      'id',
      'status',
      'approval_status',
      'movement_type',
      'requester',
      'from_location',
      'to_location',
      'movement_date',
      'expected_return_date',
      'asset_type',
      'vendor',
      'created_time',
      'last_updated_date',
      'closed_date',
      'created_by',
    ])
  })

  it('returns a frozen array', () => {
    expect(Object.isFrozen(getAvailableColumnsForTable())).toBe(true)
  })

  it('does not let callers push onto the returned array', () => {
    const columns = getAvailableColumnsForTable()
    expect(() => {
      'use strict'
      columns.push({ key: 'injected' })
    }).toThrow()
    expect(columns).toHaveLength(15)
  })

  it('returns a fresh array on each call', () => {
    expect(getAvailableColumnsForTable()).not.toBe(getAvailableColumnsForTable())
  })

  it('gives every column a unique key', () => {
    const keys = getAvailableColumnsForTable().map((c) => c.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('numbers the orders uniquely, skipping the commented-out order 2', () => {
    const orders = getAvailableColumnsForTable().map((c) => c.order)
    expect(new Set(orders).size).toBe(orders.length)
    expect(orders).toEqual([1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])
  })

  it('lists the columns in ascending order value', () => {
    const orders = getAvailableColumnsForTable().map((c) => c.order)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
  })

  it('marks the first seven columns as shown by default', () => {
    const defaults = getAvailableColumnsForTable()
      .filter((c) => c.default)
      .map((c) => c.key)
    expect(defaults).toEqual([
      'name',
      'status',
      'approvalStatus',
      'movementType',
      'requesterId',
      'fromLocation',
      'toLocation',
    ])
  })

  it('hides the remaining columns by default', () => {
    const hidden = getAvailableColumnsForTable()
      .filter((c) => !c.default)
      .map((c) => c.key)
    expect(hidden).toEqual([
      'movementDate',
      'expectedDate',
      'assetType',
      'vendorId',
      'createdTime',
      'updatedTime',
      'closedDate',
      'createdById',
    ])
  })

  it('disables only the id column so it cannot be toggled off', () => {
    const disabled = getAvailableColumnsForTable()
      .filter((c) => c.disabled === true)
      .map((c) => c.key)
    expect(disabled).toEqual(['name'])
  })

  it('marks the expected columns as sortable', () => {
    const sortable = getAvailableColumnsForTable()
      .filter((c) => c.sortable === true)
      .map((c) => c.key)
    expect(sortable).toEqual([
      'name',
      'status',
      'approvalStatus',
      'requesterId',
      'movementDate',
      'expectedDate',
      'createdTime',
      'updatedTime',
      'closedDate',
      'createdById',
    ])
  })

  it('marks movementType as explicitly not sortable', () => {
    const movementType = getAvailableColumnsForTable().find((c) => c.key === 'movementType')
    expect(movementType.sortable).toBe(false)
  })

  it('gives every column a pixel width and minWidth', () => {
    getAvailableColumnsForTable().forEach((column) => {
      expect(column.width).toMatch(/^\d+px$/)
      expect(column.minWidth).toMatch(/^\d+px$/)
    })
  })

  it('never sets a minWidth wider than the width', () => {
    getAvailableColumnsForTable().forEach((column) => {
      expect(parseInt(column.minWidth, 10)).toBeLessThanOrEqual(parseInt(column.width, 10))
    })
  })

  it('describes the id column fully', () => {
    const [first] = getAvailableColumnsForTable()
    expect(first).toEqual({
      name: 'id',
      key: 'name',
      default: true,
      sortable: true,
      minWidth: '100px',
      width: '100px',
      disabled: true,
      order: 1,
    })
  })
})
