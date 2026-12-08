import { describe, it, expect, vi } from 'vitest'

vi.mock('../ciTypeStore', () => ({ mock_ciTypeStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
vi.mock('../api', () => ({ mock_api: true }))
import * as exports from '../index'

describe('ci-type/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_ciTypeStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)
    expect(exports.mock_api).toBe(true)  })
})
