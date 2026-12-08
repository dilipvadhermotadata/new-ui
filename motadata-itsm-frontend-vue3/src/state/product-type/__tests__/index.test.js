import { describe, it, expect, vi } from 'vitest'

vi.mock('../productTypeStore', () => ({ mock_productTypeStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
vi.mock('../api', () => ({ mock_api: true }))
import * as exports from '../index'

describe('product-type/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_productTypeStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)
    expect(exports.mock_api).toBe(true)  })
})
