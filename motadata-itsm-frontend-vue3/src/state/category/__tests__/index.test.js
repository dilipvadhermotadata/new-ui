import { describe, it, expect, vi } from 'vitest'

vi.mock('../categoryStore', () => ({ mock_categoryStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
vi.mock('../api', () => ({ mock_api: true }))
import * as exports from '../index'

describe('category/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_categoryStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)
    expect(exports.mock_api).toBe(true)  })
})
