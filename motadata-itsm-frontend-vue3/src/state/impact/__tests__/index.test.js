import { describe, it, expect, vi } from 'vitest'

vi.mock('../impactStore', () => ({ mock_impactStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
vi.mock('../api', () => ({ mock_api: true }))
import * as exports from '../index'

describe('impact/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_impactStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)
    expect(exports.mock_api).toBe(true)  })
})
