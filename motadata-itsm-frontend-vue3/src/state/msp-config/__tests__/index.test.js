import { describe, it, expect, vi } from 'vitest'

vi.mock('../mspConfigStore', () => ({ mock_mspConfigStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
import * as exports from '../index'

describe('msp-config/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_mspConfigStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)  })
})
