import { describe, it, expect, vi } from 'vitest'

vi.mock('../changeTypeStore', () => ({ mock_changeTypeStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
import * as exports from '../index'

describe('change-type/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_changeTypeStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)  })
})
