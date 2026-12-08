import { describe, it, expect } from 'vitest'
import { transformWolHistory } from '@data/wol-history'

describe('wol-history.js', () => {
  it('maps all fields correctly', () => {
    expect(transformWolHistory({
      id: 1,
      createdTime: 1000,
      executionSource: 'manual',
      wolStatus: 'success',
      remark: 'Done',
      updatedTime: 2000,
    })).toEqual({
      id: 1,
      createdTime: 1000,
      executionSource: 'manual',
      wolStatus: 'success',
      remark: 'Done',
      updatedTime: 2000,
    })
  })
})
