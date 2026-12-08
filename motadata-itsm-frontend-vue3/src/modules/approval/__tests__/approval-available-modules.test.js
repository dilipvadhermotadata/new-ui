import { describe, it, expect } from 'vitest'
import Constants from '@/constants'
import { approvalAvailableModules } from '../helper/approval-available-modules'

describe('approvalAvailableModules', () => {
  it('exports an array', () => {
    expect(Array.isArray(approvalAvailableModules)).toBe(true)
  })

  it('contains exactly the expected ITSM modules', () => {
    expect(approvalAvailableModules).toEqual([
      Constants.REQUEST,
      Constants.PROBLEM,
      Constants.CHANGE,
      Constants.RELEASE,
      Constants.ASSET,
      Constants.CMDB,
      Constants.ASSET_UPDATE,
      Constants.ASSET_MOVEMENT,
      Constants.PURCHASE,
      Constants.KNOWLEDGE,
    ])
  })

  it('has 10 entries', () => {
    expect(approvalAvailableModules).toHaveLength(10)
  })

  it('contains no duplicates', () => {
    expect(new Set(approvalAvailableModules).size).toBe(approvalAvailableModules.length)
  })

  it('every entry is a non-empty string', () => {
    approvalAvailableModules.forEach((m) => {
      expect(typeof m).toBe('string')
      expect(m.length).toBeGreaterThan(0)
    })
  })
})
