import { describe, it, expect, vi } from 'vitest'

vi.mock('../licenseStore', () => ({ mock_licenseStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
import * as exports from '../index'

describe('license/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_licenseStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)  })
})
